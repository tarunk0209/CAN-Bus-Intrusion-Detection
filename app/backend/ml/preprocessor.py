"""
Data preprocessing pipeline for CAN bus intrusion detection.
Handles hex conversion, missing values, feature engineering, and SMOTE balancing.
"""
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.feature_selection import mutual_info_classif
from imblearn.over_sampling import SMOTE
import joblib
import os

LABEL_MAP = {
    "Attack_free": 0,
    "DoS_attack": 1,
    "Fuzzy_attack": 2,
    "Impersonation_attack": 3,
}
LABEL_MAP_INV = {v: k for k, v in LABEL_MAP.items()}

DROP_COLS = ["Signal_1", "Message_Type", "DLC", "Byte_3", "Timestamp"]
HEX_COLS = ["Byte_1", "Byte_5", "Byte_6", "Byte_7", "Byte_8", "Signal_2"]


def _safe_hex(x):
    try:
        if isinstance(x, float):
            return x
        return int(str(x), 16)
    except Exception:
        return np.nan


def load_and_clean(csv_path: str) -> pd.DataFrame:
    df = pd.read_csv(csv_path, low_memory=False)
    df.dropna(inplace=True)
    df.drop_duplicates(inplace=True)
    for col in DROP_COLS:
        if col in df.columns:
            df.drop(columns=[col], inplace=True)
    df["Target"] = df["Target"].map(LABEL_MAP)
    for col in HEX_COLS:
        if col in df.columns:
            df[col] = df[col].apply(_safe_hex)
    df.dropna(inplace=True)
    return df


def get_feature_importance(X: pd.DataFrame, y: pd.Series) -> pd.Series:
    mi = mutual_info_classif(X, y, random_state=42)
    return pd.Series(mi, index=X.columns).sort_values(ascending=False)


def build_preprocessor(df: pd.DataFrame):
    X = df.drop("Target", axis=1)
    y = df["Target"]
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    # Only apply SMOTE if classes are imbalanced
    counts = y.value_counts()
    if counts.max() / (counts.min() + 1) > 1.5:
        smote = SMOTE(random_state=42, k_neighbors=min(5, counts.min() - 1))
        X_res, y_res = smote.fit_resample(X_scaled, y)
    else:
        X_res, y_res = X_scaled, y.values
    return X_res, y_res, scaler, list(X.columns)


def save_preprocessor(scaler, feature_names, path="models/scaler.pkl"):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    joblib.dump({"scaler": scaler, "features": feature_names}, path)


def load_preprocessor(path="models/scaler.pkl"):
    obj = joblib.load(path)
    return obj["scaler"], obj["features"]


def transform_input(raw: dict, scaler, feature_names) -> np.ndarray:
    row = [float(raw.get(f, 0)) for f in feature_names]
    return scaler.transform([row])

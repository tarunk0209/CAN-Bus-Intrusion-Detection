"""
Model training: Random Forest, XGBoost, LightGBM, Stacking Ensemble.
Hyperparameter tuning via Optuna.
"""
import numpy as np
import joblib
import os
from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    classification_report, roc_auc_score, confusion_matrix,
    f1_score, precision_score, recall_score, accuracy_score
)
from sklearn.model_selection import cross_val_score
import xgboost as xgb
import lightgbm as lgb

try:
    import optuna
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    OPTUNA_AVAILABLE = True
except ImportError:
    OPTUNA_AVAILABLE = False


def train_random_forest(X_train, y_train):
    clf = RandomForestClassifier(n_estimators=100, max_depth=15, random_state=42, n_jobs=-1)
    clf.fit(X_train, y_train)
    return clf


def train_xgboost(X_train, y_train):
    clf = xgb.XGBClassifier(
        n_estimators=100, max_depth=6, learning_rate=0.2,
        use_label_encoder=False, eval_metric="mlogloss",
        random_state=42, n_jobs=-1, tree_method="hist"
    )
    clf.fit(X_train, y_train)
    return clf


def train_lightgbm(X_train, y_train):
    clf = lgb.LGBMClassifier(
        n_estimators=100, max_depth=6, learning_rate=0.2,
        random_state=42, n_jobs=-1, verbose=-1
    )
    clf.fit(X_train, y_train)
    return clf


def train_stacking(X_train, y_train):
    estimators = [
        ("rf",  RandomForestClassifier(n_estimators=50, max_depth=10, random_state=42, n_jobs=-1)),
        ("xgb", xgb.XGBClassifier(n_estimators=50, max_depth=5, use_label_encoder=False,
                                   eval_metric="mlogloss", random_state=42, n_jobs=-1, tree_method="hist")),
        ("lgb", lgb.LGBMClassifier(n_estimators=50, max_depth=5, random_state=42, n_jobs=-1, verbose=-1)),
    ]
    stack = StackingClassifier(
        estimators=estimators,
        final_estimator=LogisticRegression(max_iter=500, random_state=42),
        cv=3, n_jobs=-1
    )
    stack.fit(X_train, y_train)
    return stack


def tune_xgboost(X_train, y_train, n_trials=30):
    if not OPTUNA_AVAILABLE:
        return train_xgboost(X_train, y_train)

    def objective(trial):
        params = {
            "n_estimators": trial.suggest_int("n_estimators", 100, 500),
            "max_depth": trial.suggest_int("max_depth", 3, 12),
            "learning_rate": trial.suggest_float("learning_rate", 0.01, 0.3, log=True),
            "subsample": trial.suggest_float("subsample", 0.6, 1.0),
            "colsample_bytree": trial.suggest_float("colsample_bytree", 0.6, 1.0),
            "use_label_encoder": False,
            "eval_metric": "mlogloss",
            "random_state": 42,
            "n_jobs": -1,
        }
        clf = xgb.XGBClassifier(**params)
        scores = cross_val_score(clf, X_train, y_train, cv=3, scoring="f1_weighted", n_jobs=-1)
        return scores.mean()

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=n_trials)
    best = study.best_params
    best.update({"use_label_encoder": False, "eval_metric": "mlogloss", "random_state": 42, "n_jobs": -1})
    clf = xgb.XGBClassifier(**best)
    clf.fit(X_train, y_train)
    return clf


def evaluate_model(clf, X_test, y_test, label_names=None):
    y_pred = clf.predict(X_test)
    y_proba = None
    try:
        y_proba = clf.predict_proba(X_test)
    except Exception:
        pass

    metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "f1_weighted": float(f1_score(y_test, y_pred, average="weighted")),
        "precision_weighted": float(precision_score(y_test, y_pred, average="weighted", zero_division=0)),
        "recall_weighted": float(recall_score(y_test, y_pred, average="weighted", zero_division=0)),
        "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
        "classification_report": classification_report(
            y_test, y_pred, target_names=label_names, output_dict=True
        ),
    }
    if y_proba is not None:
        try:
            metrics["roc_auc"] = float(roc_auc_score(y_test, y_proba, multi_class="ovr", average="weighted"))
        except Exception:
            pass
    return metrics


def save_model(clf, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    joblib.dump(clf, path)


def load_model(path):
    return joblib.load(path)

"""
CAN Bus Intrusion Detection System - Backend
Fixed: training pipeline, CSV parsing, predictions, progress streaming
"""
import os, json, asyncio, random, sqlite3, joblib, traceback
from datetime import datetime, timedelta
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel
import uvicorn

from sklearn.ensemble import RandomForestClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, f1_score, precision_score,
    recall_score, confusion_matrix, classification_report, roc_auc_score
)
from sklearn.feature_selection import mutual_info_classif

try:
    import xgboost as xgb; XGB = True
except: XGB = False

try:
    import lightgbm as lgb; LGB = True
except: LGB = False

# ─────────────────────────────────────────────────────────────────────────────
SECRET   = "can-ids-secret-2024"
ALGO     = "HS256"
EXP_MIN  = 1440
MODEL_DIR = "models"
DATA_DIR  = "data"
DB_FILE   = "data/predictions.db"
USERS_DB  = "data/users.db"

LABELS = {0:"Attack_free", 1:"DoS_attack", 2:"Fuzzy_attack", 3:"Impersonation_attack"}
LABEL_TO_ID = {v:k for k,v in LABELS.items()}

DROP_CANDIDATES = ["Signal_1","Message_Type","DLC","Byte_3","Timestamp"]
HEX_CANDIDATES  = ["Byte_1","Byte_5","Byte_6","Byte_7","Byte_8","Signal_2"]

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(DATA_DIR,  exist_ok=True)

TRAIN_PROGRESS = {"status": "idle", "step": "", "pct": 0, "error": ""}

# ─── App ──────────────────────────────────────────────────────────────────────
app = FastAPI(title="CAN IDS", version="4.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

# ─── Auth ─────────────────────────────────────────────────────────────────────
pwd  = CryptContext(schemes=["bcrypt"], deprecated="auto")
oa2  = OAuth2PasswordBearer(tokenUrl="auth/token")

# ─── Users DB ─────────────────────────────────────────────────────────────────
def users_db_init():
    c = sqlite3.connect(USERS_DB)
    c.execute("""CREATE TABLE IF NOT EXISTS users(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL)""")
    # seed default admin
    exists = c.execute("SELECT 1 FROM users WHERE email=?", ("admin@ids.com",)).fetchone()
    if not exists:
        c.execute("INSERT INTO users VALUES(NULL,?,?,?,?,?)",
            ("Admin", "admin@ids.com", "",
             pwd.hash("secret"), datetime.utcnow().isoformat()))
    c.commit(); c.close()

def user_get(email):
    c = sqlite3.connect(USERS_DB)
    row = c.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
    c.close()
    if not row: return None
    return {"id":row[0],"name":row[1],"email":row[2],"phone":row[3],"password_hash":row[4]}

def user_create(name, email, phone, password):
    c = sqlite3.connect(USERS_DB)
    try:
        c.execute("INSERT INTO users VALUES(NULL,?,?,?,?,?)",
            (name, email, phone, pwd.hash(password), datetime.utcnow().isoformat()))
        c.commit()
    except sqlite3.IntegrityError:
        raise ValueError("Email already registered")
    finally:
        c.close()

def make_token(email):
    return jwt.encode({"sub":email,"exp":datetime.utcnow()+timedelta(minutes=EXP_MIN)}, SECRET, ALGO)

async def auth(t: str = Depends(oa2)):
    try:
        d = jwt.decode(t, SECRET, algorithms=[ALGO])
        u = d.get("sub")
        if not u: raise HTTPException(401,"Bad token")
        user = user_get(u)
        if not user: raise HTTPException(401,"Bad token")
        return u
    except JWTError: raise HTTPException(401,"Bad token")

class RegisterReq(BaseModel):
    name: str
    email: str
    phone: str = ""
    password: str
    confirm_password: str

@app.post("/auth/register")
async def register(req: RegisterReq):
    if req.password != req.confirm_password:
        raise HTTPException(400, "Passwords do not match")
    if len(req.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters")
    if not req.email or "@" not in req.email:
        raise HTTPException(400, "Invalid email address")
    try:
        user_create(req.name.strip(), req.email.strip().lower(), req.phone.strip(), req.password)
    except ValueError as e:
        raise HTTPException(400, str(e))
    return {"status": "ok", "message": "Registration successful"}

@app.post("/auth/token")
async def login(f: OAuth2PasswordRequestForm = Depends()):
    user = user_get(f.username.strip().lower())
    if not user or not pwd.verify(f.password, user["password_hash"]):
        raise HTTPException(400, "Wrong email or password")
    return {"access_token": make_token(user["email"]), "token_type": "bearer",
            "user_name": user["name"], "user_email": user["email"]}

@app.get("/auth/me")
async def me(email: str = Depends(auth)):
    user = user_get(email)
    return {"name": user["name"], "email": user["email"], "phone": user["phone"]}

# ─── DB ───────────────────────────────────────────────────────────────────────
def db_init():
    c = sqlite3.connect(DB_FILE)
    c.execute("""CREATE TABLE IF NOT EXISTS preds(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ts TEXT, inp TEXT, pred INTEGER,
        label TEXT, conf REAL, threat TEXT, shap TEXT)""")
    c.commit(); c.close()

def db_log(inp, pred, label, conf, threat, shap=None):
    c = sqlite3.connect(DB_FILE)
    c.execute("INSERT INTO preds VALUES(NULL,?,?,?,?,?,?,?)",
        (datetime.utcnow().isoformat(), json.dumps(inp),
         pred, label, conf, threat, json.dumps(shap) if shap else None))
    c.commit(); c.close()

def db_get(limit=100):
    c = sqlite3.connect(DB_FILE)
    rows = c.execute("SELECT * FROM preds ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    c.close()
    cols = ["id","timestamp","input_data","prediction","label","confidence","threat_level","shap_top"]
    result = []
    for r in rows:
        d = dict(zip(cols, r))
        try: d["input_data"] = json.loads(d["input_data"])
        except: d["input_data"] = {}
        if d["shap_top"]:
            try: d["shap_top"] = json.loads(d["shap_top"])
            except: d["shap_top"] = None
        result.append(d)
    return result

def db_stats():
    c = sqlite3.connect(DB_FILE)
    total   = c.execute("SELECT COUNT(*) FROM preds").fetchone()[0]
    attacks = c.execute("SELECT COUNT(*) FROM preds WHERE pred!=0").fetchone()[0]
    c.close()
    return {"total":total,"attacks":attacks,"normal":total-attacks}

# ─── State ────────────────────────────────────────────────────────────────────
S = {"model":None,"scaler":None,"features":None,"metrics":None,"mtype":None}

def load_state():
    sp = f"{MODEL_DIR}/scaler.pkl"
    mp = f"{MODEL_DIR}/best_model.pkl"
    ep = f"{MODEL_DIR}/metrics.json"
    try:
        if os.path.exists(sp) and os.path.exists(mp):
            obj = joblib.load(sp)
            S["scaler"]   = obj["scaler"]
            S["features"] = obj["features"]
            S["model"]    = joblib.load(mp)
        if os.path.exists(ep):
            with open(ep) as f: S["metrics"] = json.load(f)
    except Exception as e:
        print(f"[WARN] Could not load saved model: {e}")

@app.on_event("startup")
async def startup():
    db_init(); users_db_init(); load_state()

# ─── Data helpers ─────────────────────────────────────────────────────────────
def to_num(x):
    try:
        if isinstance(x, (int, float)) and not np.isnan(float(x)):
            return float(x)
        s = str(x).strip()
        # Try decimal first
        try: return float(s)
        except: pass
        # Try hex
        return float(int(s, 16))
    except:
        return np.nan

def find_target_column(df):
    """Find target column with flexible name matching."""
    for col in df.columns:
        if col.lower() in ["target", "label", "class", "attack_type", "type"]:
            return col
    return None

def load_csv(path):
    df = pd.read_csv(path, low_memory=False)

    # Strip whitespace from column names
    df.columns = df.columns.str.strip()

    # Find target column
    target_col = find_target_column(df)
    if target_col is None:
        raise ValueError(f"No target column found. Columns: {list(df.columns)}")

    # Rename to Target if needed
    if target_col != "Target":
        df.rename(columns={target_col: "Target"}, inplace=True)

    # Drop unwanted columns
    for c in DROP_CANDIDATES:
        if c in df.columns:
            df.drop(columns=[c], inplace=True)

    # Map string labels to integers
    unique_vals = df["Target"].dropna().unique()
    # Check if already numeric
    try:
        df["Target"] = pd.to_numeric(df["Target"])
        # Validate range
        valid_ids = set(LABELS.keys())
        df = df[df["Target"].isin(valid_ids)]
    except (ValueError, TypeError):
        # Map string labels
        df["Target"] = df["Target"].map(LABEL_TO_ID)

    df.dropna(subset=["Target"], inplace=True)
    df["Target"] = df["Target"].astype(int)

    # Convert hex columns
    for c in HEX_CANDIDATES:
        if c in df.columns:
            df[c] = df[c].apply(to_num)

    # Drop rows with NaN in feature columns
    feature_cols = [c for c in df.columns if c != "Target"]
    df[feature_cols] = df[feature_cols].apply(pd.to_numeric, errors='coerce')
    df.dropna(inplace=True)
    df.drop_duplicates(inplace=True)

    if df.empty:
        raise ValueError("Dataset is empty after cleaning. Check your CSV format.")

    return df

def smart_sample(df, n=15000):
    parts = []
    for lbl in df["Target"].unique():
        sub = df[df["Target"]==lbl]
        parts.append(sub.sample(min(len(sub), n), random_state=42))
    return pd.concat(parts, ignore_index=True).sample(frac=1, random_state=42)

def do_preprocess(df):
    feat = [c for c in df.columns if c != "Target"]
    X = df[feat].values.astype(float)
    y = df["Target"].values.astype(int)
    sc = StandardScaler()
    X  = sc.fit_transform(X)
    return X, y, sc, feat

def get_shap(model, X, features):
    try:
        import shap
        # Use approximate SHAP for speed — no slow exact tree traversal
        exp  = shap.TreeExplainer(model, feature_perturbation="tree_path_dependent")
        vals = exp.shap_values(X, check_additivity=False)
        if isinstance(vals, list): vals = vals[0]
        v = vals[0] if vals.ndim > 1 else vals
        return sorted([(f, float(val)) for f, val in zip(features, v)],
                      key=lambda x: abs(x[1]), reverse=True)[:8]
    except:
        return []

def threat(pred, conf):
    if pred == 0: return "low"
    return "high" if conf > 0.85 else "medium"

def set_progress(status, step, pct, error=""):
    TRAIN_PROGRESS["status"] = status
    TRAIN_PROGRESS["step"]   = step
    TRAIN_PROGRESS["pct"]    = pct
    TRAIN_PROGRESS["error"]  = error

# ─── Training Progress SSE ────────────────────────────────────────────────────
@app.get("/train-progress")
async def train_progress():
    async def gen():
        while True:
            yield f"data: {json.dumps(TRAIN_PROGRESS)}\n\n"
            if TRAIN_PROGRESS["status"] in ("done", "error"):
                break
            await asyncio.sleep(0.5)
    return StreamingResponse(gen(), media_type="text/event-stream")

# ─── Train ────────────────────────────────────────────────────────────────────
@app.post("/train")
async def train(
    file: UploadFile = File(...),
    model_type: str = "xgb",
    _=Depends(auth)
):
    set_progress("running", "Reading CSV file…", 5)
    path = f"{DATA_DIR}/uploaded.csv"

    try:
        content = await file.read()
        with open(path, "wb") as f: f.write(content)
    except Exception as e:
        set_progress("error", "", 0, f"File upload failed: {e}")
        raise HTTPException(400, f"File upload failed: {e}")

    # Load CSV
    set_progress("running", "Parsing and cleaning data…", 15)
    try:
        df = load_csv(path)
    except Exception as e:
        set_progress("error", "", 0, str(e))
        raise HTTPException(400, f"CSV error: {e}")

    class_dist = {LABELS.get(int(k), str(k)): int(v)
                  for k, v in df["Target"].value_counts().items()}
    total_rows = len(df)

    # Need at least 2 classes
    if len(df["Target"].unique()) < 2:
        msg = "Dataset must have at least 2 different attack types"
        set_progress("error", "", 0, msg)
        raise HTTPException(400, msg)

    # Sample
    set_progress("running", "Sampling balanced dataset…", 25)
    df = smart_sample(df, 15000)

    # Preprocess
    set_progress("running", "Preprocessing features…", 35)
    try:
        X, y, sc, features = do_preprocess(df)
    except Exception as e:
        set_progress("error", "", 0, f"Preprocess error: {e}")
        raise HTTPException(400, f"Preprocess error: {e}")

    # Split
    X_tr, X_te, y_tr, y_te = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y)

    # Build model
    set_progress("running", f"Training {model_type.upper()} model…", 50)
    try:
        if model_type == "rf":
            clf = RandomForestClassifier(
                n_estimators=150, max_depth=15, random_state=42, n_jobs=-1,
                min_samples_split=5, min_samples_leaf=2)
        elif model_type == "lgb" and LGB:
            clf = lgb.LGBMClassifier(
                n_estimators=200, max_depth=8, learning_rate=0.1,
                num_leaves=63, random_state=42, n_jobs=-1, verbose=-1,
                subsample=0.8, colsample_bytree=0.8)
        elif model_type == "stacking":
            base = [("rf", RandomForestClassifier(
                n_estimators=100, max_depth=12, random_state=42, n_jobs=-1))]
            if XGB:
                base.append(("xgb", xgb.XGBClassifier(
                    n_estimators=100, max_depth=6, learning_rate=0.1,
                    use_label_encoder=False, eval_metric="mlogloss",
                    random_state=42, n_jobs=-1, tree_method="hist",
                    subsample=0.8, colsample_bytree=0.8)))
            if LGB:
                base.append(("lgb", lgb.LGBMClassifier(
                    n_estimators=100, max_depth=6, random_state=42,
                    n_jobs=-1, verbose=-1)))
            clf = StackingClassifier(
                estimators=base,
                final_estimator=LogisticRegression(max_iter=1000, C=1.0),
                cv=3, n_jobs=-1)
        else:  # xgb default
            if XGB:
                clf = xgb.XGBClassifier(
                    n_estimators=200, max_depth=7, learning_rate=0.1,
                    use_label_encoder=False, eval_metric="mlogloss",
                    random_state=42, n_jobs=-1, tree_method="hist",
                    subsample=0.8, colsample_bytree=0.8,
                    min_child_weight=3, gamma=0.1)
            else:
                clf = RandomForestClassifier(
                    n_estimators=150, max_depth=15, random_state=42, n_jobs=-1)

        clf.fit(X_tr, y_tr)
    except Exception as e:
        err = traceback.format_exc()
        set_progress("error", "", 0, f"Training error: {e}")
        raise HTTPException(500, f"Training error: {e}\n{err}")

    # Evaluate
    set_progress("running", "Evaluating model performance…", 80)
    y_pred  = clf.predict(X_te)
    y_proba = clf.predict_proba(X_te)
    lnames  = [LABELS[i] for i in sorted(LABELS)]

    metrics = {
        "accuracy":           float(accuracy_score(y_te, y_pred)),
        "f1_weighted":        float(f1_score(y_te, y_pred, average="weighted")),
        "precision_weighted": float(precision_score(y_te, y_pred, average="weighted", zero_division=0)),
        "recall_weighted":    float(recall_score(y_te, y_pred, average="weighted", zero_division=0)),
        "confusion_matrix":   confusion_matrix(y_te, y_pred).tolist(),
        "classification_report": classification_report(
            y_te, y_pred, target_names=lnames, output_dict=True),
        "model_type": model_type,
        "trained_at": datetime.utcnow().isoformat(),
        "total_rows": total_rows,
        "class_distribution": class_dist,
    }
    try:
        metrics["roc_auc"] = float(
            roc_auc_score(y_te, y_proba, multi_class="ovr", average="weighted"))
    except: pass

    try:
        mi = mutual_info_classif(X_tr, y_tr, random_state=42)
        metrics["feature_importance"] = {f: float(v) for f, v in zip(features, mi)}
    except:
        metrics["feature_importance"] = {}

    # Save
    set_progress("running", "Saving model…", 92)
    joblib.dump({"scaler": sc, "features": features}, f"{MODEL_DIR}/scaler.pkl")
    joblib.dump(clf, f"{MODEL_DIR}/best_model.pkl")
    with open(f"{MODEL_DIR}/metrics.json", "w") as f: json.dump(metrics, f)

    S["model"] = clf; S["scaler"] = sc; S["features"] = features
    S["metrics"] = metrics; S["mtype"] = model_type

    set_progress("done", "Training complete!", 100)

    return {
        "status": "ok",
        "metrics": metrics,
        "total_rows": total_rows,
        "class_distribution": class_dist,
    }

# ─── Predict ──────────────────────────────────────────────────────────────────
class PredReq(BaseModel):
    features: dict

@app.post("/predict")
async def predict(req: PredReq, _=Depends(auth)):
    if S["model"] is None:
        raise HTTPException(400, "No model trained yet. Please go to Detection page and train first.")
    if not req.features:
        raise HTTPException(400, "No features provided.")

    try:
        row = [float(req.features.get(f, 0)) for f in S["features"]]
        X   = S["scaler"].transform([row])
        pred  = int(S["model"].predict(X)[0])
        proba = S["model"].predict_proba(X)[0]
        conf  = float(proba[pred])
        label = LABELS.get(pred, "Unknown")
        thr   = threat(pred, conf)
    except Exception as e:
        raise HTTPException(500, f"Prediction error: {e}")

    # SHAP — best effort, never blocks the response
    shap_vals = []
    try:
        shap_vals = get_shap(S["model"], X, S["features"])
    except Exception:
        pass

    try:
        db_log(req.features, pred, label, conf, thr, shap_vals)
    except Exception:
        pass

    return {
        "prediction": pred,
        "label": label,
        "confidence": conf,
        "threat_level": thr,
        "probabilities": {LABELS[i]: float(p) for i, p in enumerate(proba)},
        "shap_top_features": shap_vals,
    }

# ─── Stream ───────────────────────────────────────────────────────────────────
async def _gen():
    while True:
        await asyncio.sleep(1)
        p = random.choices([0,1,2,3], weights=[0.7,0.1,0.1,0.1])[0]
        c = round(random.uniform(0.75, 0.99), 4)
        yield f"data: {json.dumps({'timestamp':datetime.utcnow().isoformat(),'prediction':p,'label':LABELS[p],'confidence':c,'threat_level':threat(p,c)})}\n\n"

@app.get("/stream")
async def stream():
    return StreamingResponse(_gen(), media_type="text/event-stream")

# ─── Other endpoints ──────────────────────────────────────────────────────────
@app.get("/metrics")
async def metrics(_=Depends(auth)):
    if not S["metrics"]: raise HTTPException(404, "No metrics yet")
    return S["metrics"]

@app.get("/logs")
async def logs(limit: int = 100, _=Depends(auth)):
    return db_get(limit)

@app.get("/stats")
async def stats(_=Depends(auth)):
    s = db_stats()
    if S["metrics"]:
        s["accuracy"]    = S["metrics"].get("accuracy")
        s["f1_weighted"] = S["metrics"].get("f1_weighted")
        s["model_type"]  = S["metrics"].get("model_type")
    return s

FALLBACK = {
    "Attack_free":          {"Message_ID":790.0,"Byte_2":0.0,"Byte_4":8.0,"Byte_1":5.0,"Byte_5":5.0,"Byte_6":32.0,"Byte_7":234.0,"Byte_8":10.0,"Signal_2":26.0},
    "DoS_attack":           {"Message_ID":2016.0,"Byte_2":0.0,"Byte_4":8.0,"Byte_1":0.0,"Byte_5":0.0,"Byte_6":0.0,"Byte_7":0.0,"Byte_8":0.0,"Signal_2":0.0},
    "Fuzzy_attack":         {"Message_ID":1500.0,"Byte_2":0.0,"Byte_4":8.0,"Byte_1":173.0,"Byte_5":89.0,"Byte_6":201.0,"Byte_7":34.0,"Byte_8":167.0,"Signal_2":112.0},
    "Impersonation_attack": {"Message_ID":688.0,"Byte_2":0.0,"Byte_4":5.0,"Byte_1":114.0,"Byte_5":0.0,"Byte_6":0.0,"Byte_7":7.0,"Byte_8":48.0,"Signal_2":26.0},
}

@app.get("/demo-data")
async def demo_data():
    path = f"{DATA_DIR}/uploaded.csv"
    if not os.path.exists(path): return FALLBACK
    try:
        df = load_csv(path)
        result = {}
        for name, lid in LABEL_TO_ID.items():
            sub = df[df["Target"] == lid]
            if len(sub):
                row = sub.sample(1, random_state=42).drop(columns=["Target"]).iloc[0].to_dict()
                result[name] = {k: float(v) for k, v in row.items()}
        return result if len(result) >= 2 else FALLBACK
    except:
        return FALLBACK

@app.post("/compare-models")
async def compare_models(
    file: UploadFile = File(...),
    _=Depends(auth)
):
    path = f"{DATA_DIR}/uploaded.csv"
    content = await file.read()
    with open(path, "wb") as f: f.write(content)

    try:
        df = load_csv(path)
    except Exception as e:
        raise HTTPException(400, f"CSV error: {e}")

    # Use small sample for fast comparison — 3000 per class max
    df = smart_sample(df, 3000)
    X, y, sc, features = do_preprocess(df)
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    lnames = [LABELS[i] for i in sorted(LABELS)]

    def eval_model(clf):
        clf.fit(X_tr, y_tr)
        y_pred  = clf.predict(X_te)
        y_proba = clf.predict_proba(X_te)
        m = {
            "accuracy":           float(accuracy_score(y_te, y_pred)),
            "f1_weighted":        float(f1_score(y_te, y_pred, average="weighted")),
            "precision_weighted": float(precision_score(y_te, y_pred, average="weighted", zero_division=0)),
            "recall_weighted":    float(recall_score(y_te, y_pred, average="weighted", zero_division=0)),
        }
        try:
            m["roc_auc"] = float(roc_auc_score(y_te, y_proba, multi_class="ovr", average="weighted"))
        except: pass
        return m

    models = {
        "rf":  RandomForestClassifier(n_estimators=50, max_depth=10, random_state=42, n_jobs=-1),
        "xgb": xgb.XGBClassifier(n_estimators=50, max_depth=5, learning_rate=0.2,
                   use_label_encoder=False, eval_metric="mlogloss",
                   random_state=42, n_jobs=-1, tree_method="hist") if XGB
               else RandomForestClassifier(n_estimators=50, random_state=42, n_jobs=-1),
        "lgb": lgb.LGBMClassifier(n_estimators=50, max_depth=5, learning_rate=0.2,
                   random_state=42, n_jobs=-1, verbose=-1) if LGB
               else RandomForestClassifier(n_estimators=50, random_state=42, n_jobs=-1),
        "stacking": StackingClassifier(
            estimators=[
                ("rf",  RandomForestClassifier(n_estimators=30, max_depth=8, random_state=42, n_jobs=-1)),
                ("xgb", xgb.XGBClassifier(n_estimators=30, max_depth=4, use_label_encoder=False,
                            eval_metric="mlogloss", random_state=42, n_jobs=-1, tree_method="hist")),
            ] if XGB else [
                ("rf",  RandomForestClassifier(n_estimators=30, max_depth=8, random_state=42, n_jobs=-1)),
            ],
            final_estimator=LogisticRegression(max_iter=300),
            cv=3, n_jobs=-1
        ),
    }

    results = {}
    loop = asyncio.get_event_loop()
    for name, clf in models.items():
        try:
            metrics = await loop.run_in_executor(None, eval_model, clf)
            results[name] = {"status": "ok", "metrics": metrics}
        except Exception as e:
            results[name] = {"status": "error", "error": str(e)}

    return {"results": results, "sample_size": len(df)}
async def health():
    return {
        "status": "ok",
        "model_loaded": S["model"] is not None,
        "features": S["features"] if S["features"] else [],
        "model_type": S["mtype"],
    }

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "model_loaded": S["model"] is not None,
        "features": S["features"] if S["features"] else [],
        "model_type": S["mtype"],
    }

@app.get("/train-status")
async def train_status():
    return TRAIN_PROGRESS

@app.get("/dataset-info")
async def dataset_info(_=Depends(auth)):
    path = f"{DATA_DIR}/uploaded.csv"
    if not os.path.exists(path):
        raise HTTPException(404, "No dataset uploaded yet")
    try:
        df = load_csv(path)
        preview = df.head(10).to_dict(orient="records")
        stats = {
            "rows": len(df),
            "columns": list(df.columns),
            "class_distribution": {LABELS.get(int(k),str(k)):int(v)
                for k,v in df["Target"].value_counts().items()},
            "missing_values": 0,
            "preview": preview,
            "dtypes": {c: str(df[c].dtype) for c in df.columns},
            "describe": df.describe().round(3).to_dict(),
        }
        return stats
    except Exception as e:
        raise HTTPException(400, str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

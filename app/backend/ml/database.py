"""
SQLite database for prediction logging.
"""
import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.environ.get("DB_PATH", "data/predictions.db")


def _get_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    return conn


def init_db():
    conn = _get_conn()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            input_data TEXT NOT NULL,
            prediction INTEGER NOT NULL,
            label TEXT NOT NULL,
            confidence REAL NOT NULL,
            threat_level TEXT NOT NULL,
            shap_top TEXT
        )
    """)
    conn.commit()
    conn.close()


def log_prediction(input_data: dict, prediction: int, label: str,
                   confidence: float, threat_level: str, shap_top=None):
    conn = _get_conn()
    conn.execute(
        """INSERT INTO predictions
           (timestamp, input_data, prediction, label, confidence, threat_level, shap_top)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (
            datetime.utcnow().isoformat(),
            json.dumps(input_data),
            prediction,
            label,
            confidence,
            threat_level,
            json.dumps(shap_top) if shap_top else None,
        ),
    )
    conn.commit()
    conn.close()


def get_recent_predictions(limit=100):
    conn = _get_conn()
    rows = conn.execute(
        "SELECT * FROM predictions ORDER BY id DESC LIMIT ?", (limit,)
    ).fetchall()
    conn.close()
    cols = ["id", "timestamp", "input_data", "prediction", "label",
            "confidence", "threat_level", "shap_top"]
    result = []
    for row in rows:
        d = dict(zip(cols, row))
        d["input_data"] = json.loads(d["input_data"])
        if d["shap_top"]:
            d["shap_top"] = json.loads(d["shap_top"])
        result.append(d)
    return result


def get_stats():
    conn = _get_conn()
    total = conn.execute("SELECT COUNT(*) FROM predictions").fetchone()[0]
    attacks = conn.execute(
        "SELECT COUNT(*) FROM predictions WHERE prediction != 0"
    ).fetchone()[0]
    conn.close()
    return {"total": total, "attacks": attacks, "normal": total - attacks}

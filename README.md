# 🚗 Controller Area Network (CAN) Bus Intrusion Detection System

<div align="center">

![CAN IDS Banner](https://img.shields.io/badge/CAN%20Bus-Intrusion%20Detection-blue?style=for-the-badge&logo=shield&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

**An AI-powered cybersecurity system that detects intrusions in smart vehicle CAN bus networks in real time.**

</div>

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Attack Types Detected](#-attack-types-detected)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Quick Start](#-quick-start)
- [ML Pipeline](#-ml-pipeline)
- [API Endpoints](#-api-endpoints)
- [Dataset](#-dataset)
- [Screenshots](#-screenshots)
- [Default Credentials](#-default-credentials)

---

## 🔍 Overview

Modern vehicles contain hundreds of Electronic Control Units (ECUs) communicating over the **CAN (Controller Area Network) bus**. This internal network is vulnerable to cyber attacks that can compromise vehicle safety.

This system uses **Machine Learning** to monitor CAN bus traffic and classify each frame as:
- ✅ Normal (Attack-free)
- 🔴 DoS Attack
- 🟠 Fuzzy Attack
- 🟡 Impersonation Attack

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🧠 **Multi-Model AI** | Random Forest, XGBoost, LightGBM, Stacking Ensemble |
| 📊 **Real-time Dashboard** | Live charts, confusion matrix, feature importance |
| 🔴 **Live Monitor** | Server-Sent Events (SSE) real-time CAN bus simulation |
| 🔍 **Explainable AI** | SHAP values show exactly why a frame was flagged |
| 🚗 **Vehicle Digital Twin** | Visual SVG showing which components are under attack |
| 📋 **Detection History** | Full log of all predictions with CSV export |
| ⚖️ **Model Comparison** | Compare all 4 AI models side-by-side |
| 🔐 **JWT Authentication** | Secure login with bcrypt password hashing |
| 🐳 **Docker Support** | One-command deployment with Docker Compose |

---

## 🛡️ Attack Types Detected

| Attack | Code | Description |
|--------|------|-------------|
| **Attack_free** | 0 | Normal vehicle operation — no threat |
| **DoS Attack** | 1 | Floods the CAN bus with fake messages to disable systems |
| **Fuzzy Attack** | 2 | Injects random malicious data into the network |
| **Impersonation Attack** | 3 | Spoofs a trusted ECU to send unauthorized commands |

---

## 🧰 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | FastAPI, Uvicorn, Python 3.10+ |
| **ML** | scikit-learn, XGBoost, LightGBM, SHAP, Optuna |
| **Data Balancing** | imbalanced-learn (SMOTE) |
| **Authentication** | python-jose (JWT), passlib (bcrypt) |
| **Database** | SQLite |
| **Frontend** | React 18, Vite, Tailwind CSS |
| **Charts** | Recharts |
| **Container** | Docker, Docker Compose |

---

## 📁 Project Structure

```
Controller-Area-Network-Bus-Intrusion-Detection-System/
├── app/
│   ├── backend/                  # FastAPI + ML pipeline
│   │   ├── main.py               # API server
│   │   ├── ml/
│   │   │   ├── preprocessor.py   # Data cleaning, SMOTE, scaling
│   │   │   ├── trainer.py        # RF, XGBoost, LightGBM, Stacking
│   │   │   ├── explainer.py      # SHAP explanations
│   │   │   └── database.py       # SQLite prediction logging
│   │   ├── models/               # Saved model + scaler (auto-created)
│   │   ├── data/                 # Uploaded datasets + SQLite DB
│   │   └── requirements.txt
│   ├── frontend/                 # React + Vite + Tailwind dashboard
│   │   └── src/
│   │       ├── pages/            # Dashboard, LiveFeed, Detection, Logs, etc.
│   │       ├── components/       # VehicleTwin, ThreatIntelPanel, Layout
│   │       └── api/              # Axios client with JWT
│   └── docker-compose.yml
├── BACKEND/
│   ├── CODE/                     # Jupyter notebooks + LSTM model
│   └── 10) CAN-Intrusion Dataset/ # Raw CSV datasets
├── DATASET/                      # Original raw .txt dataset files
└── FRONTEND/                     # Legacy Flask app (original version)
```

---

## ⚡ Quick Start

### Option 1 — Local Development

#### Backend

```bash
cd app/backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs available at: **http://localhost:8000/docs**

#### Frontend

```bash
cd app/frontend
npm install
npm run dev
```

Dashboard available at: **http://localhost:3000**

---

### Option 2 — Docker (Recommended)

```bash
cd app
docker-compose up --build
```

- Frontend → **http://localhost:3000**
- Backend API → **http://localhost:8000**

---

## 🧠 ML Pipeline

### Training (`POST /train`)

1. Upload `CAN_Intrusion.csv`
2. Auto-preprocessing: hex conversion, null handling, deduplication
3. Smart sampling (20,000 rows per class)
4. StandardScaler normalization
5. Mutual Information feature selection
6. Choose model:
   - `xgb` — XGBoost (**default**, fast & accurate)
   - `rf` — Random Forest (reliable baseline)
   - `lgb` — LightGBM (Microsoft fast boosting)
   - `stacking` — RF + XGBoost + LightGBM → Logistic Regression (**best accuracy**)
7. Evaluation: Accuracy, F1, Precision, Recall, ROC-AUC, Confusion Matrix

### Prediction (`POST /predict`)

- Returns: label, confidence score, threat level (Low/Medium/High)
- Class probabilities for all 4 categories
- Top SHAP feature contributions (Explainable AI)
- Every prediction is logged to SQLite

### Live Stream (`GET /stream`)

- Server-Sent Events (SSE) — real-time simulated CAN bus traffic
- Displayed as live chart + event feed in the dashboard

---

## 🌐 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/token` | ❌ | Get JWT token |
| POST | `/train` | ✅ | Train model on uploaded CSV |
| POST | `/predict` | ✅ | Single prediction + SHAP |
| GET | `/stream` | ❌ | SSE live simulation |
| GET | `/metrics` | ✅ | Model performance metrics |
| GET | `/logs` | ✅ | Prediction history |
| GET | `/stats` | ✅ | Dashboard statistics |
| GET | `/demo-data` | ❌ | Sample data for each attack type |
| GET | `/health` | ❌ | Health check |

---

## 📊 Dataset

Uses the **CAN-Intrusion Dataset** — a publicly available benchmark dataset for vehicle network intrusion detection.

**Dataset files:**
- `Attack_free_dataset` — Normal CAN bus traffic
- `DoS_attack_dataset` — Denial of Service attack traffic
- `Fuzzy_attack_dataset` — Fuzzy injection attack traffic
- `Impersonation_attack_dataset` — Impersonation attack traffic

**Features used:**
| Feature | Description |
|---------|-------------|
| `Message_ID` | CAN frame identifier |
| `Byte_1` to `Byte_8` | Data bytes (hex converted to decimal) |
| `Byte_2`, `Byte_4` | Additional data fields |
| `Signal_2` | Signal value |

---

## 🔐 Default Credentials

| Username | Password |
|----------|----------|
| `admin` | `secret` |

> ⚠️ Change `SECRET_KEY` in `docker-compose.yml` before deploying to production.

---

## 📸 Screenshots

| Page | Description |
|------|-------------|
| 🏠 Home | Landing page with system overview |
| 🔍 Detection | Upload CSV → Train AI → Run detection |
| 📡 Live Monitor | Real-time CAN bus traffic with attack alerts |
| 📊 Dashboard | Charts, confusion matrix, model metrics |
| ⚖️ AI Models | Compare all 4 models side-by-side |
| 📋 History | Full prediction log with CSV export |
| ℹ️ About | FAQ and system explanation |

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

<div align="center">
Made with ❤️ for Vehicle Cybersecurity
</div>

# Echo-Vision Assistant

AI-powered vision assistant that captures webcam frames and produces spoken scene descriptions.

This repository contains a simple AI-powered vision assistant that captures webcam frames and produces spoken scene descriptions. It has two parts:

- `obj_caption_api.py` — Python/FastAPI backend that runs a BLIP image-captioning model and exposes a `/caption` endpoint.
- `frontend/` — React + Vite frontend that captures webcam frames, sends them to the backend, and speaks the returned captions.

This README explains how to set up and run the project on Windows, what dependencies are required, and helpful troubleshooting tips.

## Quick Start (Windows)

**Backend** (one-time setup + run):
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn obj_caption_api:app --host 127.0.0.1 --port 8000 --reload
```

**Frontend** (new PowerShell window):
```powershell
cd frontend
npm install
npm run dev
```

Open the frontend URL shown by Vite (usually `http://localhost:5173`).

## Troubleshooting

- **If `Activate.ps1` is blocked**: Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` then run the Activate command again.
- **If browser blocks camera**: Allow camera permission and close other apps using the camera.
- **If frontend can't reach backend**: Make sure backend is running on `127.0.0.1:8000`.
- **If `pip install` fails for torch**: Follow https://pytorch.org/get-started/locally/ to install the correct wheel for your system.

# Echo-Vision Assistant — README

This repository contains a simple AI-powered vision assistant that captures webcam frames and produces spoken scene descriptions. It has two parts:

- `obj_caption_api.py` — Python/FastAPI backend that runs a BLIP image-captioning model and exposes a `/caption` endpoint.
- `frontend/` — React + Vite frontend that captures webcam frames, sends them to the backend, and speaks the returned captions.

This README explains how to set up and run the project on Windows or Linux, what dependencies are required, and helpful troubleshooting tips.

---

## Quick answers

- Frontend dependencies: run `npm install` in the `frontend` folder — this installs everything listed in `frontend/package.json`.
- Backend dependencies: use the provided `requirements.txt` (see below). Note: `torch` installation varies by OS and whether you want CUDA support.

---

## 1) Backend setup (Python)

1. Create and activate a virtual environment (recommended).

Windows PowerShell:

```powershell
cd "c:\Users\harsh\OneDrive\Desktop\prototype"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
# AI Vision Assistant — Quick Start (Windows)

Quick answers
- Frontend: run `npm install` in `frontend` (this installs everything listed in package.json).
- Backend: run `pip install -r requirements.txt` (use a virtual environment).

Commands (PowerShell)

1) Open PowerShell and go to your project folder:

```powershell
cd <path-to-project>
```

2) Backend (one-time setup + run):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn obj_caption_api:app --host 127.0.0.1 --port 8000 --reload
```

3) Frontend (in a new PowerShell window):

```powershell
cd frontend
npm install
npm run dev
```

Open the frontend URL shown by Vite (usually `http://localhost:5173`). The backend runs at `http://127.0.0.1:8000`.

That's it — these are the only commands you need to run the project locally on Windows.

---

## Quick answers

- Frontend dependencies: run `npm install` in the `frontend` folder — this installs everything listed in `frontend/package.json`.
- Backend dependencies: use the provided `requirements.txt` (see below). Note: `torch` installation varies by OS and whether you want CUDA support.

---

## 1) Backend setup (Python)

1. Create and activate a virtual environment (recommended).

Windows PowerShell:

## Windows — Quick start (simple)

Follow these steps on Windows (PowerShell). These are the minimal commands to get the project running locally.

1) Open PowerShell and go to the project folder (replace <path-to-project> with where you cloned the repo)

```powershell
cd "<path-to-project>"
```

2) Backend: create & activate virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

3) Backend: install Python dependencies

```powershell
pip install -r requirements.txt
```

Note: If you plan to use GPU acceleration, install the correct `torch` wheel for your CUDA version using instructions from https://pytorch.org/get-started/locally/ before running the app.

4) Backend: start the API server

```powershell
.\.venv\Scripts\python.exe -m uvicorn obj_caption_api:app --host 127.0.0.1 --port 8000 --reload
```

If successful, the backend will be available at `http://127.0.0.1:8000` (interactive docs at `/docs`).

5) Frontend: install Node modules and start dev server (new PowerShell window)

```powershell
cd frontend
npm install
npm run dev
```

Open the URL shown by the dev server (usually `http://localhost:5173`). The frontend captures your webcam and sends frames to the backend.

---
4. The frontend receives the caption and uses the browser `speechSynthesis` API to speak the caption aloud.

---

## Troubleshooting & tips

- If the backend is slow or runs out of memory (OOM), try using a smaller model or run on a machine with more RAM/GPU memory.
- If `pip install` fails for `torch`, follow the install instructions at https://pytorch.org/get-started/locally/ and install the wheel that matches your system and CUDA version.
- If the browser cannot access the webcam, ensure you grant camera permission and close other apps that might be using the camera.
- If the frontend cannot reach the backend (CORS/network), make sure the backend is running on `127.0.0.1:8000` and that `obj_caption_api.py` allows connections from `http://localhost:5173` if needed.

---

## GitHub / repository notes

- A `.gitignore` has been added to exclude virtual environments, `node_modules`, caches, and editor settings. Customize it before publishing if you want to include/exclude additional files.
- Commit and push as usual:

```bash
git init
git add .
git commit -m "Initial commit - AI Vision Assistant"
git branch -M main
git remote add origin <your-github-url>
git push -u origin main
```

If you want, I can create a small GitHub Actions workflow to run a quick install check on push.
2. The frame is posted to the backend `POST /caption` as a `multipart/form-data` file.

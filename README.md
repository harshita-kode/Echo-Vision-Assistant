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
# AI Vision Assistant — README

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
```

Linux / macOS:

```bash
cd /path/to/prototype
python3 -m venv .venv
source .venv/bin/activate
```

2. Install dependencies

For most users (CPU-only), run:

```powershell
pip install -r requirements.txt
```

3. Important: PyTorch (torch) install note

`torch` is platform-specific. If you want CUDA (GPU) support, use the official install command from https://pytorch.org/get-started/locally/ and choose the correct CUDA version.

Example (Linux GPU):

```bash
# Example - choose appropriate command from PyTorch website
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```

If you don't need GPU, the simple `pip install -r requirements.txt` will install CPU builds (may be slower).

4. Start the backend server

```powershell
# From repository root
.\.venv\Scripts\python.exe -m uvicorn obj_caption_api:app --host 0.0.0.0 --port 8000 --reload
```

Replace the Python executable path with the one from your virtual environment (on macOS/Linux the venv path is `.venv/bin/python`).

Open http://localhost:8000/docs to see the FastAPI interactive docs.

---

## 2) Frontend setup (React + Vite)

1. Install Node dependencies (one-time)

```powershell
cd frontend
npm install
```

`npm install` reads `frontend/package.json` and installs all listed packages — you don't need to install each package manually.

2. Start the dev server

```powershell
npm run dev
```

Open the address shown in the terminal (usually http://localhost:5173) to see the UI.

---

## 3) How it works (end-to-end)

1. The frontend captures a webcam frame using MediaDevices and draws it to a hidden `<canvas>`.
2. The frame is posted to the backend `POST /caption` as a `multipart/form-data` file.
3. The backend runs the BLIP model to generate a caption and returns a JSON `{ "caption": "..." }`.
4. The frontend receives the caption and uses the browser `speechSynthesis` API to speak the caption aloud.

---

## 4) Performance tips

- Use a GPU with CUDA to speed up model inference. Use the official PyTorch wheel suitable for your CUDA version.
- Reduce model size if you need lower latency (use `Salesforce/blip-image-captioning-base` instead of larger variants). Base model is a good compromise.
- Run server and browser on the same machine for minimal network latency.
- Avoid large images: if needed, resize on the backend before running the model.

---

## 5) Troubleshooting

- If the backend is slow or OOMs, install a smaller model or add swap / get more RAM/GPU memory.
- `torch` errors on install: follow the PyTorch website instructions for your OS and CUDA version.
- Webcam not accessible in browser: make sure to allow camera permission and that no other app is blocking it.
- CORS issues: If frontend runs on a different origin, update `obj_caption_api.py` CORS allow_origins to include that origin (e.g., `http://localhost:5173`).

---

## 6) GitHub publishing notes

1. A `.gitignore` has been added at the repository root to ignore things like the virtual environment and `node_modules`.

Example `.gitignore` entries (created):

```
.venv/
node_modules/
__pycache__/
*.pyc
dist/
.env
.pth
frontend/node_modules/
```

2. Commit and push:

```bash
git init
git add .
git commit -m "Initial commit - AI Vision Assistant"
git branch -M main
git remote add origin <your-github-url>
git push -u origin main
```

---

## 7) Notes & next steps

- If you want better accuracy and faster latency, consider using a GPU and switching to an optimized runtime (ONNX, TorchScript) or a smaller detection model like YOLOv8 for object detection combined with a lightweight captioning approach.
- If you want me to create a `requirements.txt` with more tightly pinned versions, add CI, or include a small GitHub Actions workflow, I can add those next.

---

## 8) Pinned dependencies & repository hygiene (added)

I added a pinned `requirements.txt` (recommended for reproducible installs) and a `.gitignore` to keep the repo clean. The pinned packages are included in `requirements.txt` at the project root. Note that `torch` is platform-specific — if you need CUDA support, install the appropriate PyTorch wheel from https://pytorch.org/get-started/locally/ instead of the generic `pip install`.

Sample instructions to use the pinned file (Windows PowerShell):

```powershell
# From repository root (activate your venv first)
pip install -r requirements.txt
```

`.gitignore` (created) contains common entries to ignore virtual environments, `node_modules`, model/cache directories, and editor settings. You can customize it if needed.

## 9) Commit & publish to GitHub (recommended steps)

```bash
git init
git add .
git commit -m "Initial commit - AI Vision Assistant (pinned deps, gitignore)"
git branch -M main
git remote add origin <your-github-url>
git push -u origin main
```

If you'd like, I can also create a small GitHub Actions workflow to check installation or run linting on pull requests.

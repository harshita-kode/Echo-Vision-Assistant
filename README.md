# Echo Vision

A camera assistant for people who are blind or have low vision. Point your phone at something and it tells you what's there, using **BLIP** image captioning served from a **FastAPI** backend. You can also ask questions about what the camera sees ("Is the door open?") using BLIP's visual question answering model.

## How it works

```
Phone camera ──frame (640px JPEG)──▶ FastAPI ──▶ BLIP-large captioning ──▶ clean-up ──▶ caption
                                        └──────▶ BLIP-VQA (for questions) ──────────▶ answer
                         spoken aloud in the browser ◀──────────────────────────────────┘
```

- **Captioning:** `Salesforce/blip-image-captioning-large`, beam search (3 beams) with a repetition penalty
- **Questions:** `Salesforce/blip-vqa-base`
- **Clean-up:** strips BLIP's web-text artifacts ("arafed", "there is …") before speaking
- **Serving:** models load once at startup, run fp16 on GPU, and inference runs in a worker thread so the API stays responsive
- **Frontend:** React, Web Speech API, large high-contrast controls, and an Auto mode that speaks only when the scene changes

## Accuracy

Evaluated on a fixed 500-image subset of COCO val2017 against the 5 human captions per image (`backend/eval`).

| model | beams | prompt | BLEU-4 | CIDEr | CIDEr before clean-up | ms/image |
|---|---|---|---|---|---|---|
| _fill from eval/results/results.md_ | | | | | | |

The full table, plus the 5 best and 5 worst captions, is in [`backend/eval/results/results.md`](backend/eval/results/results.md).

**Caveat:** BLIP was fine-tuned on COCO (Karpathy train split), which overlaps with COCO 2017 val, so these numbers are optimistic. The comparison between settings is still fair because every setting uses the same images.

## Run it

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```    

# frontend (new terminal)
cd frontend
npm install
npm run dev                           # http://localhost:5173
```

Settings (environment variables): `CAPTION_MODEL`, `VQA_MODEL`, `ENABLE_VQA`, `NUM_BEAMS`, `ALLOWED_ORIGINS`, `MAX_UPLOAD_MB`. The frontend reads `VITE_API_URL`.

## API

| method | path | body | returns |
|---|---|---|---|
| GET | `/health` | none | model names and device |
| POST | `/caption` | `file` (image) | `caption`, `latency_ms` |
| POST | `/ask` | `file` (image), `question` | `answer`, `latency_ms` |

## Tests and evaluation

```bash
cd backend
pip install -r requirements-dev.txt
pytest -q
python -m eval.evaluate --images data/val2017 --annotations data/annotations/captions_val2017.json
```

## Limits

BLIP describes the overall scene. It doesn't measure distance or reliably read text. It's a helper, not a mobility aid.
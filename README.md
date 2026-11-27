# Echo Vision

A camera assistant for people who are blind or have low vision. Point your phone at something and it tells you what's there out loud, using **BLIP** image captioning served from a **FastAPI** backend. You can also ask questions about what the camera sees ("Is the door open?") using BLIP's visual question answering model.

## How it works

```
Phone camera ──frame (640px JPEG)──▶ FastAPI ──▶ BLIP captioning ──▶ clean-up ──▶ caption
                                        └──────▶ BLIP-VQA (for questions) ────▶ answer
                         spoken aloud in the browser ◀────────────────────────────┘
```

- **Captioning:** `Salesforce/blip-image-captioning-large`, beam search (3 beams) with a repetition penalty
- **Questions:** `Salesforce/blip-vqa-base`
- **Clean-up:** strips BLIP's web-text artifacts ("arafed", "there is …") before speaking
- **Serving:** models load once at startup, run in fp16 on GPU, and inference runs in a worker thread so the API stays responsive
- **Frontend:** plain HTML/CSS/JS served by FastAPI, read aloud with the Web Speech API. Large controls, screen-reader friendly, and an Auto mode that speaks only when the scene changes

## Accuracy

Evaluated on a fixed 500-image subset of COCO val2017, scored against the 5 human-written captions for each image (`backend/eval`). CIDEr is shown on a 0–1+ scale; papers usually multiply it by 100.

| model | beams | prompt | CIDEr | ms/image (CPU) |
|---|---|---|---|---|
| base | 1 | – | 1.024 | 2431 |
| base | 1 | "a picture of" | 0.790 | 2463 |
| **base** | **3** | **–** | **1.247** | **4071** |
| base | 3 | "a picture of" | 1.107 | 3886 |
| base | 5 | – | 1.251 | 5621 |

**Findings**
- **Beam search helps a lot:** 3 beams improve CIDEr by 22% over greedy decoding (1.024 → 1.247).
- **More beams aren't worth it:** 5 beams scores almost the same as 3 (+0.3%) but is 38% slower, so the app uses 3.
- **Prompting hurts:** the common "a picture of" prompt lowers CIDEr by 11–23%, so the app doesn't use it.

The full table, plus the 5 best and 5 worst captions, is in [`backend/eval/results/results.md`](backend/eval/results/results.md).

**Caveat:** BLIP was fine-tuned on COCO (Karpathy train split), which overlaps with COCO 2017 val, so the absolute scores are optimistic. The comparison between settings is still fair, because every setting is scored on the same images.

## Run it

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

Open http://localhost:8000 and allow the camera. The API docs are at http://localhost:8000/docs. The first start downloads the BLIP weights (about 1.9 GB).

Settings (environment variables): `CAPTION_MODEL`, `VQA_MODEL`, `ENABLE_VQA`, `NUM_BEAMS`, `ALLOWED_ORIGINS`, `MAX_UPLOAD_MB`.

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
python -m pytest -q
python -m eval.evaluate --images data/val2017 --annotations data/annotations/captions_val2017.json
```

The evaluation needs COCO val2017 images and annotations from [cocodataset.org](https://cocodataset.org/#download). A GPU is strongly recommended; the full sweep takes about 20 minutes on a free Kaggle T4.

## Limits

- BLIP describes the overall scene. It doesn't measure distance or reliably read text.
- Scores are measured on COCO-style photos; real phone-camera frames (blurry, dark, odd angles) will do worse.
- It's a helper, not a mobility aid.

## Credits

[BLIP](https://github.com/salesforce/BLIP) by Salesforce Research · Fonts: Bricolage Grotesque and Instrument Serif (SIL Open Font License) · Icons: [Lucide](https://lucide.dev) (ISC)
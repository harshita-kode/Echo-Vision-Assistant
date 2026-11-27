import io
import time
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Annotated, Protocol
from pathlib import Path

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel

from .config import settings

STATIC_DIR = Path(__file__).parent / "static"

class CaptionModel(Protocol):
    model_name: str
    device: str

    def caption(self, images: list[Image.Image], **kwargs) -> list[str]: ...


class AnswerModel(Protocol):
    model_name: str

    def answer(self, image: Image.Image, question: str) -> str: ...


@dataclass
class Models:
    captioner: CaptionModel
    answerer: AnswerModel | None = None


class CaptionResponse(BaseModel):
    caption: str
    model: str
    latency_ms: int


class AnswerResponse(BaseModel):
    question: str
    answer: str
    model: str
    latency_ms: int


class HealthResponse(BaseModel):
    status: str
    caption_model: str
    vqa_model: str | None
    device: str


def load_models() -> Models:
    from .blip import Answerer, Captioner, DecodeConfig

    captioner = Captioner(settings.caption_model, decode=DecodeConfig(num_beams=settings.num_beams))
    answerer = Answerer(settings.vqa_model, captioner.device) if settings.enable_vqa else None
    return Models(captioner, answerer)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.models = load_models()  # load once at startup, not per request
    yield


app = FastAPI(title="Echo Vision API", version="2.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def get_models(request: Request) -> Models:
    return request.app.state.models


async def read_image(file: UploadFile) -> Image.Image:
    if not (file.content_type or "").startswith("image/"):
        raise HTTPException(415, "Please upload an image (JPEG, PNG or WebP).")
    data = await file.read()
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"Image is larger than {settings.max_upload_mb} MB.")
    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except (UnidentifiedImageError, OSError):
        raise HTTPException(400, "Could not read that image.") from None
    return image


ModelsDep = Annotated[Models, Depends(get_models)]


@app.get("/health", response_model=HealthResponse)
def health(models: ModelsDep):
    return HealthResponse(
        status="ok",
        caption_model=models.captioner.model_name,
        vqa_model=models.answerer.model_name if models.answerer else None,
        device=models.captioner.device,
    )


@app.post("/caption", response_model=CaptionResponse)
async def caption(models: ModelsDep, file: UploadFile = File(...)):
    image = await read_image(file)
    start = time.perf_counter()
    [text] = await run_in_threadpool(models.captioner.caption, [image])
    return CaptionResponse(
        caption=text,
        model=models.captioner.model_name,
        latency_ms=round((time.perf_counter() - start) * 1000),
    )


@app.post("/ask", response_model=AnswerResponse)
async def ask(
    models: ModelsDep,
    file: UploadFile = File(...),
    question: str = Form(..., min_length=2, max_length=200),
):
    if models.answerer is None:
        raise HTTPException(503, "Question answering is turned off on this server.")
    image = await read_image(file)
    start = time.perf_counter()
    answer = await run_in_threadpool(models.answerer.answer, image, question.strip())
    return AnswerResponse(
        question=question.strip(),
        answer=answer,
        model=models.answerer.model_name,
        latency_ms=round((time.perf_counter() - start) * 1000),
    )


# Serve the web app from the same server. Mounted last so the API routes above take priority.
app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
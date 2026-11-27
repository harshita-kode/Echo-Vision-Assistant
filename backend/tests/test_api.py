import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.main import Models, app, get_models
from app.text import clean_caption, strip_prompt


class FakeCaptioner:
    model_name = "fake-blip"
    device = "cpu"

    def caption(self, images, **kwargs):
        return ["A dog on a sofa"] * len(images)


class FakeAnswerer:
    model_name = "fake-vqa"

    def answer(self, image, question):
        return "yes"


def png_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (32, 32), "red").save(buffer, format="PNG")
    return buffer.getvalue()


@pytest.fixture
def client():
    app.dependency_overrides[get_models] = lambda: Models(FakeCaptioner(), FakeAnswerer())
    yield TestClient(app)  # not used as a context manager, so real models never load
    app.dependency_overrides.clear()


def test_health(client):
    body = client.get("/health").json()
    assert body == {"status": "ok", "caption_model": "fake-blip", "vqa_model": "fake-vqa", "device": "cpu"}


def test_caption(client):
    res = client.post("/caption", files={"file": ("a.png", png_bytes(), "image/png")})
    assert res.status_code == 200
    assert res.json()["caption"] == "A dog on a sofa"
    assert res.json()["latency_ms"] >= 0


def test_caption_rejects_non_image(client):
    res = client.post("/caption", files={"file": ("a.txt", b"hello", "text/plain")})
    assert res.status_code == 415


def test_caption_rejects_broken_image(client):
    res = client.post("/caption", files={"file": ("a.png", b"not really a png", "image/png")})
    assert res.status_code == 400


def test_ask(client):
    res = client.post(
        "/ask",
        files={"file": ("a.png", png_bytes(), "image/png")},
        data={"question": "Is there a dog?"},
    )
    assert res.status_code == 200
    assert res.json()["answer"] == "yes"


def test_ask_needs_question(client):
    res = client.post("/ask", files={"file": ("a.png", png_bytes(), "image/png")})
    assert res.status_code == 422


def test_ask_disabled():
    app.dependency_overrides[get_models] = lambda: Models(FakeCaptioner(), None)
    res = TestClient(app).post(
        "/ask", files={"file": ("a.png", png_bytes(), "image/png")}, data={"question": "Is it day?"}
    )
    app.dependency_overrides.clear()
    assert res.status_code == 503


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("arafed man sitting at a desk", "Man sitting at a desk"),
        ("there is a cat on the bed .", "A cat on the bed"),
        ("a woman holding an umbrella", "A woman holding an umbrella"),
        ("  two   dogs  ", "Two dogs"),
    ],
)
def test_clean_caption(raw, expected):
    assert clean_caption(raw) == expected


def test_strip_prompt():
    assert strip_prompt("a picture of a red bus", "a picture of") == "a red bus"
    assert strip_prompt("a red bus", "a picture of") == "a red bus"

def test_serves_web_app(client):
    res = client.get("/")
    assert res.status_code == 200
    assert "Echo Vision" in res.text
    assert client.get("/app.js").status_code == 200
"""Thin wrappers around the Hugging Face BLIP models.

torch and transformers are imported inside the classes so the API and its
tests can be imported without loading the heavy libraries.
"""

import threading
from dataclasses import dataclass

from PIL import Image

from .text import clean_caption, strip_prompt


def pick_device() -> str:
    import torch

    if torch.cuda.is_available():
        return "cuda"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


@dataclass(frozen=True)
class DecodeConfig:
    num_beams: int = 3
    max_new_tokens: int = 30
    min_new_tokens: int = 5
    repetition_penalty: float = 1.3


class Captioner:
    def __init__(self, model_name: str, device: str | None = None, decode: DecodeConfig = DecodeConfig()):
        import torch
        from transformers import BlipForConditionalGeneration, BlipProcessor

        self._torch = torch
        self.model_name = model_name
        self.decode = decode
        self.device = device or pick_device()
        # Half precision on GPU roughly halves memory and latency with no visible quality loss.
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.processor = BlipProcessor.from_pretrained(model_name)
        self.model = BlipForConditionalGeneration.from_pretrained(model_name, dtype=self.dtype)
        self.model.to(self.device).eval()
        self._lock = threading.Lock()  # one generate() at a time on the device

    def caption(
        self,
        images: list[Image.Image],
        prompt: str | None = None,
        decode: DecodeConfig | None = None,
        clean: bool = True,
    ) -> list[str]:
        decode = decode or self.decode
        images = [image.convert("RGB") for image in images]
        if prompt:
            inputs = self.processor(images=images, text=[prompt] * len(images), return_tensors="pt")
        else:
            inputs = self.processor(images=images, return_tensors="pt")
        inputs = inputs.to(self.device, self.dtype)  # only float tensors are cast

        with self._lock, self._torch.inference_mode():
            output = self.model.generate(
                **inputs,
                num_beams=decode.num_beams,
                max_new_tokens=decode.max_new_tokens,
                min_new_tokens=decode.min_new_tokens,
                repetition_penalty=decode.repetition_penalty,
            )

        texts = self.processor.batch_decode(output, skip_special_tokens=True)
        texts = [strip_prompt(text, prompt) for text in texts]
        return [clean_caption(text) for text in texts] if clean else texts


class Answerer:
    """Visual question answering: 'Is the door open?' -> 'yes'."""

    def __init__(self, model_name: str, device: str | None = None):
        import torch
        from transformers import BlipForQuestionAnswering, BlipProcessor

        self._torch = torch
        self.model_name = model_name
        self.device = device or pick_device()
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.processor = BlipProcessor.from_pretrained(model_name)
        self.model = BlipForQuestionAnswering.from_pretrained(model_name, dtype=self.dtype)
        self.model.to(self.device).eval()
        self._lock = threading.Lock()

    def answer(self, image: Image.Image, question: str) -> str:
        inputs = self.processor(images=image.convert("RGB"), text=question, return_tensors="pt")
        inputs = inputs.to(self.device, self.dtype)
        with self._lock, self._torch.inference_mode():
            output = self.model.generate(**inputs, max_new_tokens=10)
        return self.processor.decode(output[0], skip_special_tokens=True).strip()
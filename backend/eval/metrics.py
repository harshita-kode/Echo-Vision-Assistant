import re

from pycocoevalcap.bleu.bleu import Bleu
from pycocoevalcap.cider.cider import Cider
from pycocoevalcap.rouge.rouge import Rouge


def tokenize(text: str) -> str:
    """Lowercase and drop punctuation. A Java-free stand-in for the PTB tokenizer."""
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", text.lower()).split())


def score(references: dict[int, list[str]], predictions: dict[int, str]) -> tuple[dict, dict]:
    """Standard COCO caption metrics.

    Returns overall scores and per-image CIDEr (to find the best and worst captions).
    """
    ids = sorted(predictions)
    gts = {i: [tokenize(r) for r in references[i]] for i in ids}
    res = {i: [tokenize(predictions[i])] for i in ids}

    bleu, _ = Bleu(4).compute_score(gts, res, verbose=0)
    rouge, _ = Rouge().compute_score(gts, res)
    cider, cider_per_image = Cider().compute_score(gts, res)

    overall = {
        "BLEU-1": bleu[0],
        "BLEU-4": bleu[3],
        "ROUGE-L": rouge,
        "CIDEr": cider,
    }
    return overall, dict(zip(ids, map(float, cider_per_image)))
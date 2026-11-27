"""Measure BLIP caption quality on COCO val2017.

Example:
    python -m eval.evaluate --images data/val2017 \
        --annotations data/annotations/captions_val2017.json --limit 500

Writes eval/results/results.md (table + best/worst examples) and results.json.
"""

import argparse
import json
import time
from collections import defaultdict
from itertools import product
from pathlib import Path

from PIL import Image

from app.blip import Captioner, DecodeConfig
from app.text import clean_caption

from .metrics import score

MODELS = {
    "base": "Salesforce/blip-image-captioning-base",
    "large": "Salesforce/blip-image-captioning-large",
}


def load_coco(annotation_file: Path, limit: int) -> tuple[list[dict], dict[int, list[str]]]:
    data = json.loads(annotation_file.read_text())
    images = sorted(data["images"], key=lambda im: im["id"])[:limit]  # fixed subset, same every run
    keep = {im["id"] for im in images}
    references = defaultdict(list)
    for ann in data["annotations"]:
        if ann["image_id"] in keep:
            references[ann["image_id"]].append(ann["caption"])
    return images, references


def run(captioner, images, image_dir, decode, prompt, batch_size):
    raw = {}
    start = time.perf_counter()
    for i in range(0, len(images), batch_size):
        batch = images[i : i + batch_size]
        pil = [Image.open(image_dir / im["file_name"]) for im in batch]
        texts = captioner.caption(pil, prompt=prompt, decode=decode, clean=False)
        raw.update({im["id"]: text for im, text in zip(batch, texts)})
        print(f"  {min(i + batch_size, len(images))}/{len(images)}", end="\r")
    ms_per_image = (time.perf_counter() - start) * 1000 / len(images)
    return raw, ms_per_image


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--images", type=Path, required=True)
    parser.add_argument("--annotations", type=Path, required=True)
    parser.add_argument("--limit", type=int, default=500)
    parser.add_argument("--models", nargs="+", default=["base", "large"], choices=MODELS)
    parser.add_argument("--beams", nargs="+", type=int, default=[1, 3, 5])
    parser.add_argument("--prompts", nargs="+", default=["none", "a picture of"])
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--out", type=Path, default=Path("eval/results"))
    args = parser.parse_args()

    images, references = load_coco(args.annotations, args.limit)
    args.out.mkdir(parents=True, exist_ok=True)
    rows, best = [], None

    for name in args.models:
        captioner = Captioner(MODELS[name])
        print(f"\n{name} on {captioner.device}")
        for beams, prompt in product(args.beams, args.prompts):
            prompt = None if prompt == "none" else prompt
            decode = DecodeConfig(num_beams=beams)
            raw, ms = run(captioner, images, args.images, decode, prompt, args.batch_size)
            cleaned = {i: clean_caption(t) for i, t in raw.items()}

            metrics, per_image = score(references, cleaned)
            raw_cider = score(references, raw)[0]["CIDEr"]
            row = {
                "model": name,
                "beams": beams,
                "prompt": prompt or "-",
                **{k: round(v, 3) for k, v in metrics.items()},
                "CIDEr (raw)": round(raw_cider, 3),
                "ms/image": round(ms),
                "device": captioner.device,
            }
            rows.append(row)
            print(f"  beams={beams} prompt={prompt!r}: CIDEr {row['CIDEr']}  {row['ms/image']} ms/image")
            if best is None or metrics["CIDEr"] > best[0]["CIDEr"]:
                best = (row, cleaned, per_image)

    (args.out / "results.json").write_text(json.dumps(rows, indent=2))
    write_report(args.out / "results.md", rows, best, references, len(images))
    print(f"\nSaved {args.out / 'results.md'}")


def write_report(path, rows, best, references, n):
    cols = list(rows[0])
    lines = [
        f"# BLIP captioning on COCO val2017 ({n} images)",
        "",
        "| " + " | ".join(cols) + " |",
        "|" + "---|" * len(cols),
        *("| " + " | ".join(str(r[c]) for c in cols) + " |" for r in rows),
        "",
    ]
    row, captions, per_image = best
    ranked = sorted(per_image, key=per_image.get)
    lines.append(f"Best setup: **{row['model']}**, {row['beams']} beams, prompt `{row['prompt']}`.\n")
    for title, ids in (("Best captions", ranked[::-1][:5]), ("Worst captions", ranked[:5])):
        lines += [f"## {title}", "", "| image | BLIP | a human wrote | CIDEr |", "|---|---|---|---|"]
        lines += [
            f"| {i} | {captions[i]} | {references[i][0].strip()} | {per_image[i]:.2f} |" for i in ids
        ]
        lines.append("")
    path.write_text("\n".join(lines))


if __name__ == "__main__":
    main()
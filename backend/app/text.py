import re

# BLIP was trained on web alt-text, so it sometimes emits junk tokens like "arafed"
# or filler like "there is". These are stripped before the caption is spoken.
_JUNK = re.compile(r"\baraf\w*\s*", re.IGNORECASE)
_FILLER = re.compile(r"^(?:there (?:is|are)|this is|it is)\s+", re.IGNORECASE)


def strip_prompt(text: str, prompt: str | None) -> str:
    """BLIP repeats the conditioning prompt at the start of its output."""
    if prompt and text.lower().startswith(prompt.lower()):
        return text[len(prompt):].strip()
    return text.strip()


def clean_caption(text: str) -> str:
    text = _JUNK.sub("", text)
    text = _FILLER.sub("", text.strip())
    text = re.sub(r"\s+", " ", text).strip(" .,")
    return text[:1].upper() + text[1:] if text else text
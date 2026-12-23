"""
Cuts the portrait out of its flat grey background and makes a pencil-sketch copy.

Usage:  python scripts/cutout.py source/me-illustrated.webp
Writes: public/images/me-color.webp and public/images/me-sketch.webp
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "source/me-illustrated.webp")
OUT = Path("public/images")
SIZE = 900          # output size in px (square)
TOLERANCE = 72      # how far from the grey a pixel can be and still be checked as possible background
HAIR = np.array([42, 32, 30], dtype=np.float32)  # typical hair colour, used to judge thin strands


def background_mask(rgb: np.ndarray) -> np.ndarray:
    """Flood fill from the edges: every connected pixel close to the grey is background."""
    h, w, _ = rgb.shape
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    grey = np.median(edge, axis=0)
    close = np.linalg.norm(rgb.astype(np.int16) - grey, axis=2) < TOLERANCE

    bg = np.zeros((h, w), dtype=bool)
    queue = deque()
    for x in range(w):
        for y in (0, h - 1):
            if close[y, x]:
                queue.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if close[y, x]:
                queue.append((y, x))
    for p in queue:
        bg[p] = True

    while queue:
        y, x = queue.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and close[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                queue.append((ny, nx))
    return bg


def soft_alpha(rgb: np.ndarray, region: np.ndarray, grey: np.ndarray):
    """
    Inside the background region, a thin strand is a mix of hair and grey.
    Measuring how far each pixel has moved from the grey towards the hair colour
    gives its opacity, so fine strands stay in, half-transparent, instead of being cut.
    Returns the alpha (0..255) and colours with the grey taken back out of the edges.
    """
    px = rgb.astype(np.float32)
    toward = HAIR - grey
    a = ((px - grey) @ toward) / float(toward @ toward)
    a = np.clip((a - 0.05) / 0.6, 0, 1)          # ignore tiny noise, firm up real strands
    a = np.where(region, a, 1.0)

    # remove the grey that is mixed into semi-transparent pixels
    safe = np.maximum(a, 0.08)[..., None]
    clean = np.clip(grey + (px - grey) / safe, 0, 255)
    clean = np.where(region[..., None], clean, px)
    return (a * 255).astype(np.uint8), clean.astype(np.uint8)


def pencil_sketch(img: Image.Image) -> Image.Image:
    """Classic dodge trick: grey / inverted-blurred-grey gives graphite-like lines."""
    grey = np.asarray(img.convert("L"), dtype=np.float32)
    blur = np.asarray(
        Image.fromarray(255 - grey.astype(np.uint8)).filter(ImageFilter.GaussianBlur(10)),
        dtype=np.float32,
    )
    dodge = np.clip(grey * 255 / np.maximum(255 - blur, 1), 0, 255)
    dodge = 255 - (255 - dodge) * 1.35               # a little darker
    dodge = np.clip(dodge, 0, 255).astype(np.uint8)
    # tint the graphite slightly warm so it sits nicely on the cream paper
    r = dodge
    g = np.clip(dodge * 0.97, 0, 255).astype(np.uint8)
    b = np.clip(dodge * 0.93, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([r, g, b]))


def main() -> None:
    img = Image.open(SRC).convert("RGB").resize((SIZE, SIZE), Image.LANCZOS)
    rgb = np.asarray(img)
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    grey = np.median(edge, axis=0).astype(np.float32)

    region = background_mask(rgb)
    a, clean = soft_alpha(rgb, region, grey)
    alpha = Image.fromarray(a).filter(ImageFilter.GaussianBlur(0.6))

    OUT.mkdir(parents=True, exist_ok=True)
    color = Image.fromarray(clean)
    color.putalpha(alpha)
    color.save(OUT / "me-color.webp", quality=92)

    sketch = pencil_sketch(img)
    sketch.putalpha(alpha)
    sketch.save(OUT / "me-sketch.webp", quality=92)
    print("saved", OUT / "me-color.webp", "and", OUT / "me-sketch.webp")


if __name__ == "__main__":
    main()

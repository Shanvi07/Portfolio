"""Gives the pencil sketch a soft sage tint, so the first look of the photo matches the site.

Reads:  public/images/me-sketch.webp
Writes: public/images/me-sketch-sage.webp

Usage: python scripts/tint_sketch.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

IMAGES = Path(__file__).resolve().parent.parent / "public" / "images"
SAGE = np.array([157, 168, 152]) / 255  # the sage used across the site
DEEP = np.array([94, 107, 90]) / 255  # deep sage, for the darkest pencil lines
STRENGTH = 0.5  # 0 = original sketch, 1 = fully sage

img = np.asarray(Image.open(IMAGES / "me-sketch.webp").convert("RGBA")).astype(float) / 255
rgb, alpha = img[..., :3], img[..., 3:]

# Light paper takes on the sage, dark lines lean towards deep sage.
light = rgb.mean(axis=2, keepdims=True)
tint = DEEP + (SAGE + (1 - SAGE) * 0.45 - DEEP) * light
out = rgb * (1 - STRENGTH) + tint * STRENGTH

result = np.concatenate([out, alpha], axis=2)
Image.fromarray((result.clip(0, 1) * 255).round().astype(np.uint8), "RGBA").save(
    IMAGES / "me-sketch-sage.webp", quality=92
)
print("saved", IMAGES / "me-sketch-sage.webp")

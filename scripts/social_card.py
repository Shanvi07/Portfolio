"""Draw the link preview image (public/og-image.png, 1200x630) and the favicon.

Uses the site's own fonts and the colour cut-out, so the preview matches the page.
Usage: python scripts/social_card.py
"""
import io
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont

FONTS = Path("node_modules/@fontsource-variable")
DISPLAY = FONTS / "bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2"
BODY = FONTS / "instrument-sans/files/instrument-sans-latin-standard-normal.woff2"
PHOTO = Path("public/images/me-color.webp")
OUT = Path("public/og-image.png")

CREAM = "#F3E9DA"
SAGE = "#9DA898"
BURGUNDY = "#790B13"
INK = "#2B1416"
SAGE_DEEP = "#5E6B5A"


def font(path, size, **axes):
    """Pin a variable font to fixed axes and load it into Pillow."""
    tt = TTFont(path)
    tt.flavor = None
    tt = instancer.instantiateVariableFont(tt, axes)
    buf = io.BytesIO()
    tt.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


def card():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)

    # sage panel on the right holding the photo, slightly tilted like the hero print
    d.rectangle([760, 0, W, H], fill=SAGE)
    photo = Image.open(PHOTO).convert("RGBA")
    photo.thumbnail((400, 400))
    framed = Image.new("RGBA", (photo.width + 36, photo.height + 36), "#FFFBF4")
    framed.alpha_composite(photo, (18, 18))
    framed = framed.rotate(-3, expand=True, resample=Image.BICUBIC)
    img.paste(framed, (W - framed.width - 40, (H - framed.height) // 2), framed)

    name = font(DISPLAY, 132, wght=800, wdth=80, opsz=96)
    small = font(BODY, 22, wght=600, wdth=100)
    body = font(BODY, 30, wght=450, wdth=100)

    x = 72
    d.text((x, 92), "—  FULL STACK DEVELOPER", font=small, fill=SAGE_DEEP)
    d.text((x, 138), "Shanvi", font=name, fill=BURGUNDY)
    d.text((x, 262), "Pandey.", font=name, fill=BURGUNDY)
    d.text((x, 420), "React and Node.js apps with secure", font=body, fill=INK)
    d.text((x, 460), "logins and clean APIs.", font=body, fill=INK)

    # "open to work" pill
    pill = "Open to work  ·  Bhopal, India"
    tw = d.textlength(pill, font=small)
    d.rounded_rectangle([x, 530, x + tw + 64, 576], radius=23, outline=BURGUNDY, width=2)
    d.ellipse([x + 20, 547, x + 32, 559], fill="#4F8A4A")
    d.text((x + 44, 540), pill, font=small, fill=INK)

    img.save(OUT, optimize=True)
    print("wrote", OUT, f"{OUT.stat().st_size // 1024} KB")


def favicon():
    """SVG favicon (sharp at any size) plus a PNG for Apple devices."""
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="{BURGUNDY}"/>
  <text x="29" y="45" text-anchor="middle" font-family="Bricolage Grotesque, Arial, sans-serif" font-weight="800" font-size="34" fill="{CREAM}">SP</text>
  <circle cx="50" cy="42" r="3.5" fill="{CREAM}"/>
</svg>
"""
    Path("public/favicon.svg").write_text(svg, encoding="utf-8")

    S = 180
    img = Image.new("RGB", (S, S), BURGUNDY)
    d = ImageDraw.Draw(img)
    f = font(DISPLAY, 92, wght=800, wdth=85, opsz=96)
    tw = d.textlength("SP", font=f)
    left = (S - tw - 12) / 2
    d.text((left, 36), "SP", font=f, fill=CREAM)
    d.ellipse([left + tw - 4, 112, left + tw + 12, 128], fill=CREAM)
    img.save("public/apple-touch-icon.png", optimize=True)
    print("wrote public/favicon.svg, public/apple-touch-icon.png")


if __name__ == "__main__":
    card()
    favicon()

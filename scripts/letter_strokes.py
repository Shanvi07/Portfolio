"""
Traces a centre line through every letter of the heading font, so the brushes on the
page can paint each letter the way a sign painter would: stem first, then the bowl.

Usage:  python scripts/letter_strokes.py
Writes: src/data/strokes.json

For each letter it:
  1. draws the letter at 1000px (so 1px = 1 font unit),
  2. thins it to a one-pixel centre line (skeleton),
  3. splits the line into strokes at its junctions,
  4. removes tiny spurs at corners and joins strokes that meet at a plain bend,
  5. points each stroke downwards or left-to-right, and orders them left to right,
  6. picks a brush width that covers the whole letter.
"""
import io
import json
import string
from pathlib import Path

import numpy as np
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt
from skimage.morphology import skeletonize

FONT = Path("node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2")
OUT = Path("src/data/strokes.json")
CHARS = string.ascii_letters + string.digits + ".,'’!?-&:"

# Must match the font-variation-settings used in the CSS.
STYLES = {
    "heading": {"wght": 700, "wdth": 85, "opsz": 96},  # name and section headings
    "word": {"wght": 800, "wdth": 80, "opsz": 96},     # the giant PORTFOLIO
}

PAD = 200
BASELINE = 1050
NEIGHBOURS = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


# ---------- skeleton to strokes ----------

def trace_strokes(skel):
    """Turn a one-pixel skeleton into a list of pixel paths between junctions/ends."""
    pts = set(zip(*np.nonzero(skel)))
    nbrs = {p: [(p[0] + dy, p[1] + dx) for dy, dx in NEIGHBOURS if (p[0] + dy, p[1] + dx) in pts] for p in pts}
    nodes = {p for p in pts if len(nbrs[p]) != 2}

    # neighbouring junction pixels belong to one junction
    cluster = {}
    for n in nodes:
        if n in cluster:
            continue
        stack, cid = [n], len(cluster) and max(cluster.values()) + 1
        while stack:
            q = stack.pop()
            if q in cluster:
                continue
            cluster[q] = cid
            stack += [r for r in nbrs[q] if r in nodes and r not in cluster]

    seen = set()
    paths = []
    for n in nodes:
        for nb in nbrs[n]:
            if (n, nb) in seen or nb in nodes and cluster[nb] == cluster[n]:
                continue
            path, prev, cur = [n], n, nb
            seen.add((n, nb))
            while True:
                path.append(cur)
                if cur in nodes:
                    seen.add((cur, prev))
                    break
                nxt = [r for r in nbrs[cur] if r != prev]
                if not nxt:
                    break
                seen.add((cur, nxt[0]))
                prev, cur = cur, nxt[0]
            paths.append({"pts": path, "a": cluster[path[0]], "b": cluster.get(path[-1], -1)})

    # closed loops with no junction (an O, a 0)
    visited = {p for e in paths for p in e["pts"]}
    for p in pts - visited:
        if p in visited:
            continue
        path, prev, cur = [p], None, p
        while True:
            visited.add(cur)
            nxt = [r for r in nbrs[cur] if r != prev and r not in path[-3:-1]]
            nxt = [r for r in nxt if r not in visited] or ([path[0]] if path[0] in nbrs[cur] and len(path) > 3 else [])
            if not nxt:
                break
            prev, cur = cur, nxt[0]
            path.append(cur)
            if cur == path[0]:
                break
        if len(path) > 10:
            paths.append({"pts": path, "a": -2, "b": -2})
    return paths, cluster


def degree(paths):
    deg = {}
    for e in paths:
        for k in (e["a"], e["b"]):
            if k >= 0:
                deg[k] = deg.get(k, 0) + 1
    return deg


def prune_and_join(paths, spur):
    """Drop short dead-end branches, then merge strokes that meet at a plain bend."""
    changed = True
    while changed:
        changed = False
        deg = degree(paths)
        ends = lambda k: k >= 0 and deg.get(k, 0) == 1
        for e in list(paths):
            free_a, free_b = ends(e["a"]) or e["a"] == -1, ends(e["b"]) or e["b"] == -1
            if len(e["pts"]) < spur and (free_a ^ free_b) and len(paths) > 1:
                paths.remove(e)
                changed = True
                break
        if changed:
            continue
        deg = degree(paths)
        for k, d in deg.items():
            if d != 2:
                continue
            pair = [e for e in paths if k in (e["a"], e["b"])]
            if len(pair) != 2 or pair[0] is pair[1]:
                continue
            e1, e2 = pair
            p1 = e1["pts"] if e1["b"] == k else e1["pts"][::-1]
            p2 = e2["pts"] if e2["a"] == k else e2["pts"][::-1]
            a = e1["a"] if e1["b"] == k else e1["b"]
            b = e2["b"] if e2["a"] == k else e2["a"]
            paths.remove(e1)
            paths.remove(e2)
            paths.append({"pts": p1 + p2, "a": a, "b": b})
            changed = True
            break
    return paths


def simplify(pts, eps=3.0):
    """Ramer-Douglas-Peucker: keep only the points that matter for the shape."""
    if len(pts) < 3:
        return pts
    a, b = np.array(pts[0], float), np.array(pts[-1], float)
    ab = b - a
    norm = np.hypot(*ab)
    def dist(p):
        v = np.array(p, float) - a
        return abs(ab[0] * v[1] - ab[1] * v[0]) / norm if norm else np.hypot(*v)
    d = [dist(p) for p in pts[1:-1]]
    i = int(np.argmax(d)) + 1
    if d[i - 1] > eps:
        return simplify(pts[: i + 1], eps)[:-1] + simplify(pts[i:], eps)
    return [pts[0], pts[-1]]


def orient(pts):
    """Pull strokes downwards, or left to right if they are mostly flat."""
    (y0, x0), (y1, x1) = pts[0], pts[-1]
    if pts[0] == pts[-1]:  # loop: start at its top
        top = min(range(len(pts)), key=lambda i: (pts[i][0], pts[i][1]))
        pts = pts[top:] + pts[1 : top + 1]
        return pts
    if abs(y1 - y0) >= abs(x1 - x0):
        return pts if y0 <= y1 else pts[::-1]
    return pts if x0 <= x1 else pts[::-1]


# ---------- per glyph ----------

def covers(mask, strokes, width):
    img = Image.new("L", mask.shape[::-1], 0)
    d = ImageDraw.Draw(img)
    r = width / 2
    for s in strokes:
        xy = [(x, y) for y, x in s]
        if len(xy) > 1:
            d.line(xy, fill=255, width=int(width), joint="curve")
        for x, y in (xy[0], xy[-1]):
            d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    painted = np.asarray(img) > 0
    return (mask & painted).sum() / max(mask.sum(), 1)


def glyph_data(ch, font_pil, glyphset, cmap, hmtx):
    name = cmap.get(ord(ch))
    if not name:
        return None
    adv = hmtx[name][0]
    pen = SVGPathPen(glyphset, ntos=lambda v: str(round(v)))
    glyphset[name].draw(pen)

    img = Image.new("L", (adv + PAD * 2, 1500), 0)
    ImageDraw.Draw(img).text((PAD, BASELINE), ch, font=font_pil, fill=255, anchor="ls")
    mask = np.asarray(img) > 127
    if not mask.any():
        return {"adv": adv, "d": pen.getCommands(), "w": 0, "strokes": []}

    dist = distance_transform_edt(mask)
    skel = skeletonize(mask)
    stem = float(np.percentile(dist[skel], 90)) * 2

    paths, _ = trace_strokes(skel)
    paths = prune_and_join(paths, spur=max(8, stem * 0.5))
    strokes = [orient(simplify(e["pts"])) for e in paths if len(e["pts"]) > 2]
    if not strokes:  # a dot: one tiny stroke through its centre
        ys, xs = np.nonzero(mask)
        cy, cx = int(ys.mean()), int(xs.mean())
        strokes = [[(cy - 1, cx), (cy + 1, cx)]]
    strokes.sort(key=lambda s: (round(min(x for _, x in s) / 60), min(y for y, _ in s)))

    width = stem * 1.15
    while covers(mask, strokes, width) < 0.995 and width < stem * 3:
        width *= 1.1

    to_units = lambda s: [int(v) for y, x in s for v in (x - PAD, BASELINE - y)]
    return {"adv": adv, "d": pen.getCommands(), "w": round(width), "strokes": [to_units(s) for s in strokes]}


def build_style(axes):
    font = TTFont(FONT)
    font = instancer.instantiateVariableFont(font, axes)
    buf = io.BytesIO()
    font.save(buf)
    buf.seek(0)
    font_pil = ImageFont.truetype(buf, 1000)
    cmap = font.getBestCmap()
    glyphset = font.getGlyphSet()
    hmtx = font["hmtx"]
    glyphs = {}
    for ch in CHARS:
        g = glyph_data(ch, font_pil, glyphset, cmap, hmtx)
        if g:
            glyphs[ch] = g
    return glyphs, font


def main():
    data = {"styles": {}}
    for key, axes in STYLES.items():
        glyphs, font = build_style(axes)
        data["styles"][key] = glyphs
        data["upm"] = font["head"].unitsPerEm
        data["ascent"] = font["hhea"].ascent
        data["descent"] = font["hhea"].descent
        print(f"{key}: {len(glyphs)} letters, {sum(len(g['strokes']) for g in glyphs.values())} strokes")
    OUT.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")
    print("saved", OUT, f"({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()

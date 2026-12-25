"""Build depth, lighting, window and motion masks for the living-photo shader.

Run from the project root with Python + Pillow + NumPy:
    python tools/make_masks.py
Inputs are the processed web photos in public/media; outputs go to public/masks.
Coordinates are normalised (x right, y down) against each photo.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / "public" / "media"
OUT = ROOT / "public" / "masks"
OUT.mkdir(parents=True, exist_ok=True)
PREVIEW = Path("/tmp/opencode/preview")
PREVIEW.mkdir(parents=True, exist_ok=True)
W = 1280


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def blur(arr, radius):
    """Gaussian blur a float array in [0,1] using Pillow."""
    im = Image.fromarray(np.uint8(np.clip(arr, 0, 1) * 255))
    im = im.filter(ImageFilter.GaussianBlur(radius=radius))
    return np.asarray(im).astype(np.float32) / 255.0


def load(name):
    im = Image.open(MEDIA / f"photo-{name}.webp").convert("RGB")
    h = round(im.height * W / im.width)
    im = im.resize((W, h), Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255.0


def grid(h, w):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    return x / (w - 1), y / (h - 1)


def ellipse_weight(X, Y, cx, cy, rx, ry, soft=0.35):
    """1 inside, fading smoothly to 0 at radius (1+soft)."""
    d = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)
    return 1.0 - smoothstep(1.0 - soft, 1.0 + soft * 0.35, d)


def soft_rect(X, Y, x0, y0, x1, y1, feather):
    fx = smoothstep(x0 - feather, x0 + feather, X) * (1 - smoothstep(x1 - feather, x1 + feather, X))
    fy = smoothstep(y0 - feather, y0 + feather, Y) * (1 - smoothstep(y1 - feather, y1 + feather, Y))
    return fx * fy


def save_gray(name, arr, denoise=False):
    im = Image.fromarray(np.uint8(np.clip(arr, 0, 1) * 255), "L")
    if denoise:
        im = im.filter(ImageFilter.GaussianBlur(0.6))
    im.save(OUT / name, optimize=True)
    print("wrote", name, im.size, (OUT / name).stat().st_size // 1024, "KB")


def save_rgba(name, *channels):
    assert len(channels) == 4, len(channels)
    arr = np.dstack(channels)
    im = Image.fromarray(np.uint8(np.clip(arr, 0, 1) * 255), "RGBA")
    im.save(OUT / name, optimize=True)
    print("wrote", name, im.size, (OUT / name).stat().st_size // 1024, "KB")


def preview(name, rgb, layers):
    base = Image.fromarray(np.uint8(np.clip(rgb, 0, 1) * 255)).convert("RGB")
    panels = [base]
    for label, arr, tint in layers:
        a = np.clip(arr, 0, 1)
        overlay = rgb * (1 - 0.65 * a[..., None]) + np.array(tint, np.float32) * 0.65 * a[..., None]
        panels.append(Image.fromarray(np.uint8(np.clip(overlay, 0, 1) * 255)))
    w, h = base.size
    sheet = Image.new("RGB", (w * len(panels), h))
    for i, p in enumerate(panels):
        sheet.paste(p, (i * w, 0))
    sheet = sheet.resize((w * len(panels) // 2, h // 2), Image.LANCZOS)
    sheet.save(PREVIEW / f"{name}-masks.jpg", quality=86)


def make_eve():
    rgb = load("eve")
    h, w, _ = rgb.shape
    X, Y = grid(h, w)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    # ---------- depth: far top / near bottom, people and Newt stand forward ----------
    depth = 0.16 + 0.50 * smoothstep(0.18, 0.98, Y) + 0.10 * smoothstep(0.72, 1.0, Y)
    for (cx, cy, rx, ry, amt) in [
        (0.165, 0.60, 0.15, 0.34, 0.16),  # left man
        (0.355, 0.58, 0.11, 0.31, 0.15),  # glasses
        (0.49, 0.56, 0.085, 0.25, 0.14),  # Walter + book
        (0.62, 0.55, 0.10, 0.27, 0.14),   # Joy
        (0.80, 0.56, 0.115, 0.26, 0.15),  # Bryce
        (0.50, 0.55, 0.075, 0.085, 0.22), # Newt head
        (0.67, 0.68, 0.29, 0.16, 0.26),   # Newt body
        (0.73, 0.87, 0.14, 0.08, 0.24),   # Newt legs
    ]:
        depth += amt * ellipse_weight(X, Y, cx, cy, rx, ry, soft=0.5)
    depth = blur(np.clip(depth, 0, 1), 5)
    save_gray("eve-depth.png", depth)

    # ---------- lights: green fairy lights + warm gold glints ----------
    green_excess = g - np.maximum(r * 1.02, b * 0.98)
    green = smoothstep(0.045, 0.22, green_excess) * smoothstep(0.22, 0.55, g)
    green *= smoothstep(0.36, 0.40, X) * (1 - smoothstep(0.78, 0.80, X))  # tree + window, not teal wall alone
    green = np.clip(green, 0, 1)
    green_sharp = blur(green, 0.7)
    green_halo = blur(green, 11)
    green_halo2 = blur(green, 32)
    green_r = np.clip(green_sharp * 0.85 + green_halo * 0.75 + green_halo2 * 0.55, 0, 1)

    # warm gold garland on the tree (top right) + a few candle-like glints
    tree_region = (smoothstep(0.54, 0.58, X) * (1 - smoothstep(0.77, 0.81, X)) *
                   (1 - smoothstep(0.27, 0.33, Y)))
    warm_excess = (r - b) * 0.7 + (g - b) * 0.3
    warm = smoothstep(0.10, 0.30, warm_excess) * smoothstep(0.35, 0.72, np.maximum(r, g)) * tree_region
    warm = np.clip(warm, 0, 1)
    warm_r = np.clip(blur(warm, 0.7) * 0.7 + blur(warm, 10) * 0.75 + blur(warm, 26) * 0.5, 0, 1)

    # ---------- windows where snow can fall ----------
    win1 = soft_rect(X, Y, 0.103, 0.018, 0.325, 0.195, 0.012)
    win2 = soft_rect(X, Y, 0.395, 0.012, 0.530, 0.235, 0.012)
    windows = np.clip(blur(np.maximum(win1, win2), 4), 0, 1)

    # ---------- Newt's tail: capsule weights around a base->tip segment ----------
    bx, by, tx, ty = 0.902, 0.770, 0.947, 0.878
    vx, vy = tx - bx, ty - by
    L2 = vx * vx + vy * vy
    t = np.clip(((X - bx) * vx + (Y - by) * vy) / L2, 0, 1)
    px, py = bx + t * vx, by + t * vy
    # widen toward the fluffy tip
    rad = 0.018 + 0.027 * smoothstep(0.15, 0.85, t)
    dist = np.sqrt((X - px) ** 2 + (Y - py) ** 2)
    tail = (1 - smoothstep(rad * 0.55, rad * 1.25, dist)) * smoothstep(0.02, 0.30, t)
    tail = blur(np.clip(tail, 0, 1), 5)

    # ---------- Newt's head: soft oval, strongest at snout/ears ----------
    head = ellipse_weight(X, Y, 0.452, 0.542, 0.050, 0.052, soft=0.55)
    head = blur(head, 5)

    # ---------- right page flutter ----------
    page = ellipse_weight(X, Y, 0.548, 0.384, 0.040, 0.016, soft=0.65)
    page = blur(np.clip(page, 0, 1), 3)

    # ---------- breathing weights per person (RGBA) ----------
    people = [
        ellipse_weight(X, Y, 0.165, 0.60, 0.150, 0.330, soft=0.55),
        ellipse_weight(X, Y, 0.355, 0.58, 0.105, 0.300, soft=0.55),
        ellipse_weight(X, Y, 0.490, 0.55, 0.080, 0.230, soft=0.55),
        ellipse_weight(X, Y, 0.620, 0.53, 0.095, 0.250, soft=0.55),
    ]
    people.append(ellipse_weight(X, Y, 0.800, 0.56, 0.110, 0.250, soft=0.55))
    people = [blur(p, 5) for p in people]

    save_rgba("eve-fx.png", green_r, warm_r, windows, tail)
    # fx2: R = Newt's head, G = page flutter, B = fifth breathing weight, A unused
    save_rgba("eve-fx2.png", head, page, people[4], np.zeros_like(head))
    save_rgba("eve-people.png", *people[:4])
    preview("eve", rgb, [("green", green_r, (0.1, 1.0, 0.4)), ("warm", warm_r, (1.0, 0.7, 0.15)),
                         ("tail", tail, (1.0, 0.1, 0.6))])


def make_morning():
    rgb = load("morning")
    h, w, _ = rgb.shape
    X, Y = grid(h, w)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

    depth = 0.15 + 0.44 * smoothstep(0.20, 0.98, Y) + 0.10 * smoothstep(0.70, 1.0, Y)
    for (cx, cy, rx, ry, amt) in [
        (0.20, 0.76, 0.21, 0.28, 0.32),   # front left
        (0.46, 0.62, 0.085, 0.19, 0.22),  # green shirt
        (0.51, 0.52, 0.060, 0.11, 0.18),  # back middle
        (0.78, 0.59, 0.075, 0.14, 0.22),  # right man
        (0.92, 0.72, 0.105, 0.23, 0.30),  # right woman
        (0.62, 0.78, 0.13, 0.12, 0.18),   # gifts in the middle
        (0.17, 0.20, 0.14, 0.25, 0.10),   # tree
    ]:
        depth += amt * ellipse_weight(X, Y, cx, cy, rx, ry, soft=0.55)
    depth = blur(np.clip(depth, 0, 1), 5)
    save_gray("morning-depth.png", depth)

    # tree + room lights -> colourful points, constrained to the tree
    tree_region = (smoothstep(0.015, 0.04, X) * (1 - smoothstep(0.345, 0.39, X)) *
                   (1 - smoothstep(0.43, 0.56, Y)))
    tree_region = blur(tree_region, 5)
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / (mx + 0.001)
    cool = smoothstep(0.30, 0.75, sat) * smoothstep(0.28, 0.65, mx) * tree_region
    cool = np.clip(cool, 0, 1)
    cool_r = np.clip(blur(cool, 0.7) * 0.75 + blur(cool, 9) * 0.8 + blur(cool, 26) * 0.45, 0, 1)

    warm_excess = (r - b) * 0.7 + (g - b) * 0.3
    warm = smoothstep(0.12, 0.32, warm_excess) * smoothstep(0.38, 0.75, mx) * tree_region
    warm = np.clip(warm, 0, 1)
    warm_r = np.clip(blur(warm, 0.7) * 0.65 + blur(warm, 10) * 0.8 + blur(warm, 28) * 0.5, 0, 1)

    # glints on the gifts/cards in front (bright highlights only)
    gifts = np.zeros_like(X)
    for (cx, cy, rx, ry) in [(0.60, 0.79, 0.055, 0.065), (0.49, 0.635, 0.035, 0.05),
                             (0.755, 0.74, 0.035, 0.055), (0.55, 0.67, 0.045, 0.035),
                             (0.57, 0.94, 0.12, 0.05)]:
        gifts = np.maximum(gifts, ellipse_weight(X, Y, cx, cy, rx, ry, soft=0.5))
    glint_sel = smoothstep(0.72, 0.96, mx) * smoothstep(0.05, 0.30, sat)
    glint = blur(np.clip(glint_sel * gifts, 0, 1), 0.6)
    glint_r = np.clip(glint, 0, 1)

    # no windows in this scene; channel B unused (kept black)
    zeros = np.zeros_like(X)

    people = [
        ellipse_weight(X, Y, 0.200, 0.76, 0.200, 0.270, soft=0.55),
        ellipse_weight(X, Y, 0.460, 0.62, 0.085, 0.190, soft=0.55),
        ellipse_weight(X, Y, 0.510, 0.52, 0.055, 0.100, soft=0.55),
        ellipse_weight(X, Y, 0.780, 0.59, 0.075, 0.140, soft=0.55),
    ]
    people.append(ellipse_weight(X, Y, 0.920, 0.72, 0.100, 0.230, soft=0.55))
    people = [blur(p, 5) for p in people]

    save_rgba("morning-fx.png", cool_r, warm_r, zeros, glint_r)
    blank = np.zeros_like(X)
    # fx2: R,G,A unused; B = fifth breathing weight
    save_rgba("morning-fx2.png", blank, blank, people[4], blank)
    save_rgba("morning-people.png", *people[:4])
    preview("morning", rgb, [("cool", cool_r, (0.2, 0.9, 1.0)), ("warm", warm_r, (1.0, 0.7, 0.15)),
                             ("glint", glint_r, (1.0, 0.4, 0.8))])


if __name__ == "__main__":
    make_eve()
    make_morning()

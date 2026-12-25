"""Prepare web-ready, metadata-free copies of the two source photos.

The only photos that leave this project are the copies written to public/media
(and later copied into dist/media). They are rebuilt from pixels only, so EXIF,
GPS, XMP, IPTC, MakerNotes, thumbnails and comments never reach the web build.
The source files at the project root are left untouched and are not deployed
(they are also listed in .gitignore).

Run from the project root:
    python tools/prepare_images.py
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

from PIL import Image, ImageOps, IptcImagePlugin

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "media"
OUT.mkdir(parents=True, exist_ok=True)

SOURCES = [
    ("IMG_2960.jpeg", "eve"),
    ("IMG_2976.jpeg", "morning"),
]

MAX_EDGE = 2560
JPG_QUALITY = 86
WEBP_QUALITY = 84


def clean_image(im: Image.Image) -> Image.Image:
    """Return an RGB image built from pixels only, with no .info / metadata attached."""
    return Image.frombytes("RGB", im.size, im.tobytes())


def source_location_report(path: Path) -> str:
    """Inspect the source for GPS / location metadata (without modifying it)."""
    im = Image.open(path)
    exif = im.getexif()
    gps = exif.get_ifd(0x8825)
    xmp = im.info.get("xmp", b"") or b""
    xmp_text = xmp.decode("utf-8", "replace") if isinstance(xmp, (bytes, bytearray)) else str(xmp)
    xmp_gps = bool(re.search(r"(?:GPSLatitude|GPSLongitude|exif:GPS|geo:lat|geo:long)", xmp_text, re.I))
    iptc = IptcImagePlugin.getiptcinfo(im) or {}
    # IPTC 2:90 City, 2:92 Sub-location, 2:95 Province/State, 2:101 Country
    iptc_places = [k for k in iptc if k in ((2, 90), (2, 92), (2, 95), (2, 101))]
    parts = [f"exif_gps_entries={len(gps)}", f"xmp_gps={xmp_gps}", f"iptc_place_fields={len(iptc_places)}"]
    return ", ".join(parts)


def export(name: str, image: Image.Image) -> None:
    jpg = OUT / f"photo-{name}.jpg"
    webp = OUT / f"photo-{name}.webp"
    image.save(jpg, format="JPEG", quality=JPG_QUALITY, optimize=True, progressive=True)
    image.save(webp, format="WEBP", quality=WEBP_QUALITY, method=6)
    print(f"{name}: wrote {jpg.name} ({jpg.stat().st_size // 1024} KB) and {webp.name} ({webp.stat().st_size // 1024} KB)")


def audit(path: Path) -> list[str]:
    """Return a list of metadata problems found in a generated web image."""
    im = Image.open(path)
    problems: list[str] = []
    exif = im.getexif()
    if exif:
        problems.append("EXIF")
    if exif.get_ifd(0x8825):
        problems.append("GPS")
    if im.info.get("xmp"):
        problems.append("XMP")
    if im.info.get("photoshop"):
        problems.append("Photoshop IRB")
    if im.info.get("comment"):
        problems.append("Comment")
    if IptcImagePlugin.getiptcinfo(im):
        problems.append("IPTC")
    for key in ("exif", "xmp", "XML:com.adobe.xmp"):
        if im.info.get(key):
            problems.append(key)
    return problems


def main() -> int:
    print("Source photos (left untouched, never deployed):")
    for src_name, name in SOURCES:
        src = ROOT / src_name
        if not src.exists():
            print(f"  missing source: {src_name}", file=sys.stderr)
            return 1
        print(f"  {src_name}: {source_location_report(src)}")

        original = Image.open(src)
        upright = ImageOps.exif_transpose(original)
        clean = clean_image(upright)

        w, h = clean.size
        scale = MAX_EDGE / max(w, h)
        size = (round(w * scale), round(h * scale))
        resized = clean.resize(size, Image.LANCZOS)
        export(name, clean_image(resized))

    print("Generated web photos:")
    failed = False
    for path in sorted(OUT.glob("photo-*.*")):
        problems = audit(path)
        status = "clean (no EXIF/GPS/XMP/IPTC/comments)" if not problems else "FOUND: " + ", ".join(problems)
        print(f"  {path.name}: {status}")
        failed = failed or bool(problems)
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())

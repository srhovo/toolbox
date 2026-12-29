"""Rebuild only the embedded title font from the original TTF listed in README."""

import base64
import hashlib
import io
from pathlib import Path
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE_SHA256 = "94ea78c51086b1ea58c1744784b2335dea2c5ef1c5193b80e02c7d46b8e0283f"


def make_font(source, text):
    if hashlib.sha256(source).hexdigest() != SOURCE_SHA256:
        raise SystemExit("Unexpected source font. Check the revision listed in README.md.")
    font = TTFont(io.BytesIO(source), recalcTimestamp=False)
    missing = set(text) - set(map(chr, font.getBestCmap()))
    if missing:
        raise SystemExit("Missing glyphs: " + "".join(sorted(missing)))
    options = subset.Options()
    options.hinting = False
    options.layout_features = []
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 8, 9, 11, 13, 14]
    builder = subset.Subsetter(options=options)
    builder.populate(text=text)
    builder.subset(font)
    names = {
        1: "Snow Toolbox", 2: "Regular", 3: "SnowToolbox-Regular-1.0",
        4: "Snow Toolbox Regular", 6: "SnowToolbox-Regular",
        13: (ROOT / "OFL.txt").read_text(encoding="utf-8"),
    }
    for name_id, value in names.items():
        font["name"].setName(value, name_id, 3, 1, 0x409)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    return base64.b64encode(out.getvalue()).decode("ascii")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python tests/title_font.py KNMaiyuan-Regular.ttf")
    page = ROOT / "index.html"
    html = page.read_text(encoding="utf-8")
    titles = re.findall(r"<h[12]>([^<]+)</h[12]>", html)
    titles += re.findall(r"\bopen\('([^']+)'", html)
    # The link picker builds its title from the tool name and a shared suffix.
    text = "".join(titles) + "·复制链接"
    encoded = make_font(Path(sys.argv[1]).read_bytes(), text)
    updated, count = re.subn(r"(?<=data:font/woff2;base64,)[A-Za-z0-9+/=]+", encoded, html)
    if count != 1:
        raise SystemExit("Expected exactly one embedded WOFF2 font.")
    if updated != html:
        page.write_text(updated, encoding="utf-8")

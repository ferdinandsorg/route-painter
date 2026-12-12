"""
Baut die Schriftkopie für das Teilen-Bild aus Overused Grotesk.

Die Canvas kann keine OpenType-Features schalten. Darum werden die
Ersetzungen hier fest in die Zeichentabelle (cmap) geschrieben: die
Stilsets ss02, ss03, ss04 und ss09 und Tabellenziffern (tnum), dieselben
wie auf der Webseite (index.css) und in Figma.

Aufruf (braucht fonttools und brotli):
  python3 scripts/build-share-fonts.py
"""

import io
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "client/public/fonts/OverusedGrotesk-VF.woff2"
OUT = ROOT / "client/public/fonts/share"
UNICODES = "U+0020-007E,U+00A0-00FF,U+0152-0153,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC"

TNUM_SKIP = {"hyphen", "slash", "colon", "semicolon", "plus", "equal", "less", "greater", "multiply", "divide"}

VARIANTS = {
    "OverusedGrotesk-Share.woff2": (
        "RP Share",
        ["ss02", "ss03", "ss04", "ss09", "tnum"],
    ),
}


def subsetted() -> TTFont:
    options = subset.Options()
    options.layout_features = ["*"]
    font = TTFont(SOURCE)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
    subsetter.subset(font)
    buffer = io.BytesIO()
    font.flavor = None
    font.save(buffer)
    buffer.seek(0)
    return TTFont(buffer)


def freeze(font: TTFont, features: list[str]) -> dict[str, int]:
    gsub = font["GSUB"].table
    applied: dict[str, int] = {}
    for tag in features:
        indices = {
            index
            for record in gsub.FeatureList.FeatureRecord
            if record.FeatureTag == tag
            for index in record.Feature.LookupListIndex
        }
        for index in sorted(indices):
            lookup = gsub.LookupList.Lookup[index]
            for table in lookup.SubTable:
                if lookup.LookupType == 7:
                    table = table.ExtSubTable
                mapping = getattr(table, "mapping", None)
                if not mapping:
                    continue
                # Tabellenziffern nur für Zahlen: der breite Tabellen-Bindestrich
                # risse sonst "E-Mountain Bike" auseinander.
                if tag == "tnum":
                    mapping = {k: v for k, v in mapping.items() if k not in TNUM_SKIP}
                for cmap in font["cmap"].tables:
                    if not cmap.isUnicode():
                        continue
                    for codepoint, glyph in list(cmap.cmap.items()):
                        if glyph in mapping:
                            cmap.cmap[codepoint] = mapping[glyph]
                            applied[tag] = applied.get(tag, 0) + 1
    return applied


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for filename, (family, features) in VARIANTS.items():
        font = subsetted()
        applied = freeze(font, features)
        for record in font["name"].names:
            if record.nameID in (1, 4, 16):
                record.string = family
            elif record.nameID == 6:
                record.string = family.replace(" ", "")
        font.flavor = "woff2"
        font.save(OUT / filename)
        print(filename, applied)


if __name__ == "__main__":
    main()

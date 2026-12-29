"""Kalligrafik so'zlarni SVG chizig'iga aylantiradi (components/Calligraphy.tsx dagi WORDS uchun).

Shunda telefonga alohida shrift yuklanmaydi va harflar hamma joyda to'g'ri ulanadi.
Kerak: pip install uharfbuzz fonttools; shrift: Aref Ruqaa Bold (Google Fonts, OFL), .ttf yoki .woff2.
Ishlatish: python3 scripts/calligraphy.py SHRIFT welcome="أهلا وسهلا" ...
"""
import io, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

font = TTFont(sys.argv[1]); font.flavor = None
raw = io.BytesIO(); font.save(raw)
shaper, glyphs, names = hb.Font(hb.Face(raw.getvalue())), font.getGlyphSet(), font.getGlyphOrder()
scale = 200 / font["head"].unitsPerEm
for arg in sys.argv[2:]:
    key, word = arg.split("=")
    buf = hb.Buffer(); buf.add_str(word); buf.guess_segment_properties(); hb.shape(shaper, buf)
    assert all(g.codepoint for g in buf.glyph_infos), f"shriftda harf yo'q: {word}"
    def draw(pen, dx=0.0, dy=0.0):
        x = 0
        for g, p in zip(buf.glyph_infos, buf.glyph_positions):
            glyphs[names[g.codepoint]].draw(TransformPen(pen, (scale, 0, 0, -scale, dx + (x + p.x_offset) * scale, dy - p.y_offset * scale)))
            x += p.x_advance
    box = BoundsPen(glyphs); draw(box); x0, y0, x1, y1 = box.bounds
    svg = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip(".")); draw(svg, -x0, -y0)
    print(f'  {key}: {{ text: "{word}", w: {x1 - x0:.0f}, h: {y1 - y0:.0f}, d: "{svg.getCommands()}" }},')

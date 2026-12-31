"""OG image + touch icon for The Trailer: letterbox bars and a title in depth."""
import os, sys
from PIL import Image, ImageDraw, ImageFont
H = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("TRAILER_OUT", "/home/claude/trailer"); F = lambda n, s: ImageFont.truetype(f"{H}/ttf/{n}.ttf", int(s))
D = "bowlby-one-latin-400-normal"
def ground(w, h):
    im = Image.new("RGB", (w, h)); p = im.load()
    for y in range(h):
        for x in range(w):
            k = max(0, 1 - (x + y * .3) / (w * .62)) * .42; b = 1 - .45 * y / h; p[x, y] = tuple(int((c * b) * (1 - k) + o * k) for c, o in zip((11, 69, 82), (255, 122, 26)))
    return im
im = ground(600, 315).resize((2400, 1260), Image.BICUBIC); d = ImageDraw.Draw(im)
d.rectangle((0, 0, 2400, 150), fill="#000"); d.rectangle((0, 1110, 2400, 1260), fill="#000")
d.text((120, 330), "THE", font=F(D, 180), fill="#fff", anchor="lm"); f = F(D, 410)
while d.textlength("TRAILER", font=f) > 2090: f = F(D, f.size - 6)
for i in range(44, 0, -2): d.text((120 + i, 700 + i), "TRAILER", font=f, fill="#000" if i > 34 else ("#6b2b00" if i > 20 else "#a84400"), anchor="lm")
d.text((120, 700), "TRAILER", font=f, fill="#ff7a1a", anchor="lm")
n = sys.argv[1] if len(sys.argv) > 1 else ""; d.text((120, 1185), "COLD.FYI DEEP DIVE NO. 51" + (f"  -  {n} SOURCES" if n else ""), font=F("ibm-plex-mono-latin-600-normal", 46), fill="#ffc27a", anchor="lm")
im.resize((1200, 630), Image.LANCZOS).save(f"{OUT}/og.png")
ic = ground(180, 180).resize((720, 720), Image.BICUBIC); d = ImageDraw.Draw(ic); d.rectangle((0, 0, 720, 110), fill="#000"); d.rectangle((0, 610, 720, 720), fill="#000")
for i in range(26, 0, -2): d.text((352 + i, 362 + i), "T", font=F(D, 430), fill="#6b2b00", anchor="mm")
d.text((352, 362), "T", font=F(D, 430), fill="#ff7a1a", anchor="mm"); ic.resize((180, 180), Image.LANCZOS).save(f"{OUT}/apple-touch-icon.png"); print("og ok")

"""Download poster images for a set of designs and tile them into labelled contact sheets.

usage: .venv/Scripts/python tools/make_sheets.py <set> [limit]
  set = first  -> uses 0,1,2 (ads & social, launch & promo videos, logos & brand)
        rest   -> every other design
        ids:<id,id,...>
writes cache/posters/<id>.webp, cache/sheets/<set>/sheet_NNN.jpg and cache/sheets/<set>/index.json
(index maps "sheet_NNN" -> list of [label, design id, title, kind]).
"""
import io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIA = "https://raw.githubusercontent.com/Danil0v3s/ui-catalogue/main/media/designs/"
s = open(os.path.join(ROOT, "data.js"), encoding="utf-8").read(); C = json.loads(s[s.index("{"):s.rindex("}") + 1])
x = open(os.path.join(ROOT, "extra.js"), encoding="utf-8").read(); X = json.loads(x[x.index("{"):x.rindex("}") + 1])
D = C["designs"]
which = sys.argv[1]
limit = int(sys.argv[2]) if len(sys.argv) > 2 else None
if which == "first":
    pick = [i for i, u in enumerate(X["u"]) if set(u) & {0, 1, 2}]
elif which == "rest":
    pick = [i for i, u in enumerate(X["u"]) if not set(u) & {0, 1, 2}]
else:
    want = set(which.split(":", 1)[1].split(",")); pick = [i for i, d in enumerate(D) if d[0] in want]; which = "custom"
pick = pick[:limit] if limit else pick

PD = os.path.join(ROOT, "cache", "posters"); os.makedirs(PD, exist_ok=True)
def poster(i):
    d = D[i]
    name = d[12] or (None if d[5] else d[11])
    if not name:
        return None
    dst = os.path.join(PD, d[0] + ".webp")
    if not os.path.exists(dst):
        try:
            with urllib.request.urlopen(MEDIA + d[0] + "/" + name, timeout=60) as r:
                data = r.read()
            Image.open(io.BytesIO(data)).convert("RGB").save(dst, "WEBP", quality=85)
        except Exception as e:
            print("fail", d[0], e); return None
    return dst
with ThreadPoolExecutor(12) as ex:
    paths = list(ex.map(poster, pick))

CW, CH, COLS, ROWS, BAR = 560, 400, 3, 2, 30
font = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 22)
small = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 15)
SD = os.path.join(ROOT, "cache", "sheets", which); os.makedirs(SD, exist_ok=True)
items = [(i, p) for i, p in zip(pick, paths) if p]
index = {}
per = COLS * ROWS
for k in range(0, len(items), per):
    sheet = Image.new("RGB", (CW * COLS, (CH + BAR) * ROWS), (40, 40, 44))
    dr = ImageDraw.Draw(sheet)
    name = f"sheet_{k // per + 1:03}"
    rows = []
    for j, (i, p) in enumerate(items[k:k + per]):
        d = D[i]
        im = Image.open(p).convert("RGB"); im.thumbnail((CW - 8, CH - 8))
        cx, cy = (j % COLS) * CW, (j // COLS) * (CH + BAR)
        sheet.paste(im, (cx + (CW - im.width) // 2, cy + BAR + (CH - im.height) // 2))
        label = "ABCDEF"[j]
        kind = "video" if d[5] else "image"
        dr.rectangle([cx, cy, cx + CW - 1, cy + BAR - 1], fill=(20, 20, 22))
        dr.text((cx + 8, cy + 3), label, fill=(255, 190, 80), font=font)
        dr.text((cx + 34, cy + 7), (d[1][:58] + ("…" if len(d[1]) > 58 else "")) + ("   [video]" if d[5] else ""), fill=(220, 220, 225), font=small)
        rows.append([label, d[0], d[1], kind, C["sections"][d[3]] + " / " + d[4], d[2]])
    sheet.save(os.path.join(SD, name + ".jpg"), quality=82)
    index[name] = rows
json.dump(index, open(os.path.join(SD, "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(items), "designs on", len(index), "sheets in", SD)

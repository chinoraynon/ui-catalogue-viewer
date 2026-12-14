"""Use-case + style filters (rules over section, category, tags) and the craft ratings
-> extra.js (window.CATALOG_EXTRA), loaded by index.html next to data.js.

usage: python -I tools/build_extra.py [--counts]
ratings are read from ratings.jsonl ({"id":..., "score":1-5, "modern":1-5, "why":...} per line), if present.
"""
import collections, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(ROOT, "data.js"), encoding="utf-8").read()
C = json.loads(s[s.index("{"):s.rindex("}") + 1])
SEC, TAGS = C["sections"], C["tags"]

# (name, sections, categories "Section|Category", tags, tags-only-in-sections)
USES = [
    ("Digital ads & social", ["Ads"], ["Graphic|Social Media Graphics"], ["Ad creative", "Social post", "OG image"], None),
    ("Launch & promo videos", [], ["Ads|Launch Film", "Ads|Feature Announcement", "Ads|Product Demo", "Ads|Teaser and Trailer",
                                   "Ads|Brand Film", "Ads|Commercial", "Ads|Explainer"], ["Product launch"], ["Ads", "Motion"]),
    ("Logos & brand identity", [], ["Graphic|Logos", "Graphic|Brand Identity", "Graphic|Brand Guidelines", "Graphic|Stationery and Merch",
                                    "Graphic|Packaging", "Graphic|Type Design", "Motion|Logo Animation", "Motion|Brand Animation"],
     ["Type lockup", "Packaging"], ["Graphic", "Motion"]),
    ("App store screenshots", [], ["Ads|App Store Screenshots"], ["App store screenshot"], None),
    ("Posters & print", [], ["Graphic|Posters", "Motion|Animated Posters", "Graphic|Print and Editorial", "Graphic|Typography and Lettering"],
     ["Poster"], ["Graphic", "Motion"]),
    ("Icons & stickers", [], ["Graphic|App Icons", "Graphic|Icon Sets", "Motion|Animated Icons", "Graphic|Stickers and Emoji"], [], None),
    ("Motion graphics & titles", ["Motion"], [], ["Kinetic type", "Kinetic text"], None),
    ("Illustration & 3D art", [], ["Graphic|Illustration", "Graphic|3D Renders", "Graphic|Characters and Mascots",
                                   "Graphic|Abstract and Generative Art", "Graphic|Pixel Art"], ["3D illustration"], ["Graphic"]),
    ("Landing pages & websites", ["Sites"], [], [], None),
    ("App screens", ["Apps & Screenshots"], [], [], None),
    ("Dashboards & data", [], ["UI Elements|Charts and Graphs", "Motion|Data Visualization"], ["Dashboard", "Analytics", "Kpi cards", "Charts"], None),
    ("Presentations & decks", [], [], ["Presentation"], None),
    ("UI components", ["UI Elements"], [], [], None),
]
STYLES = [
    ("Modern & glossy", ["Glassmorphism", "Gradient", "Glow effect", "Aurora", "Holographic", "Frosted dark", "Bento grid", "Blur effect", "Liquid effect", "Shader"]),
    ("Minimal & clean", ["Minimal", "Whitespace heavy", "Spacious", "Swiss"]),
    ("Bold type", ["Oversized type", "Display type", "Bold confident", "Condensed type", "Typographic", "Extended type", "Type lockup"]),
    ("3D", ["3D render", "3D motion", "3D elements", "3D illustration", "Interactive 3D", "Isometric", "Clay"]),
    ("Dark & techy", ["Techy", "Futuristic", "Neon", "Cyberpunk", "Glitch", "Wireframe", "Ascii"]),
    ("Playful & illustrated", ["Playful", "Cute", "Quirky", "Friendly", "Joyful", "Cartoon", "Character design", "Hand drawn", "Stickers", "Emoji"]),
    ("Editorial & elegant", ["Serif", "Editorial", "Magazine", "Elegant", "Premium", "Luxury brands", "Italic type", "Script type"]),
    ("Retro & vintage", ["Retro", "Nostalgic", "Y2K", "Pixel art", "Pixel font", "Risograph", "Halftone", "Retro futurism", "Grainy", "Dithering", "Blackletter"]),
    ("Tactile & skeuomorphic", ["Skeuomorphic", "Neumorphism", "Chrome", "Soft shadows", "Textured"]),
    ("Experimental & artsy", ["Experimental", "Artsy", "Brutalist", "Generative", "Collage", "Broken grid", "Maximalist"]),
]

def uses_of(d):
    sec, cat, tags = SEC[d[3]], d[4], {TAGS[t] for t in d[9]}
    out = []
    for k, (name, secs, cats, tg, only) in enumerate(USES):
        if sec in secs or f"{sec}|{cat}" in cats or (tags & set(tg) and (only is None or sec in only)):
            out.append(k)
    return out

def styles_of(d):
    tags = {TAGS[t] for t in d[9]}
    return [k for k, (name, tg) in enumerate(STYLES) if tags & set(tg)]

rate = {}
rp = os.path.join(ROOT, "ratings.jsonl")
if os.path.exists(rp):
    for line in open(rp, encoding="utf-8"):
        line = line.strip()
        if line.startswith("{"):
            x = json.loads(line)
            rate[x["id"]] = x

D = C["designs"]
U = [uses_of(d) for d in D]
S = [styles_of(d) for d in D]
Q = [[rate[d[0]]["score"], rate[d[0]].get("modern", 0), rate[d[0]].get("why", "")] if d[0] in rate else 0 for d in D]

if "--counts" in sys.argv:
    cu = collections.Counter(k for u in U for k in u)
    cs = collections.Counter(k for x in S for k in x)
    for k, u in enumerate(USES): print(f"use   {cu[k]:5}  {u[0]}")
    for k, st in enumerate(STYLES): print(f"style {cs[k]:5}  {st[0]}")
    print("no use:", sum(1 for u in U if not u), " no style:", sum(1 for x in S if not x), " rated:", len(rate))

out = {"uses": [u[0] for u in USES], "styles": [x[0] for x in STYLES], "u": U, "s": S, "q": Q}
open(os.path.join(ROOT, "extra.js"), "w", encoding="utf-8").write(
    "window.CATALOG_EXTRA=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print("extra.js written,", round(os.path.getsize(os.path.join(ROOT, "extra.js")) / 1e3), "KB")

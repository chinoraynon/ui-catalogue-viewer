# UI Catalogue craft rating — rubric

You rate designs from a curated design-inspiration catalogue (ads, launch videos, logos, brand identity, posters, sites, UI). The owner is a 3D/motion artist who wants to find the BEST references to learn from and borrow for digital ads, logos and modern brand work.

Input: contact sheets (JPG, 6 designs each, labelled A–F with the design title; "[video]" means the picture is one poster frame from a video) and `index.json`, which maps each sheet to rows of [label, design id, title, image/video, section / category, description].

For each design output one JSON object per line (JSON Lines), nothing else:

{"id": "<design id from index.json>", "score": 4, "modern": 5, "conf": "high", "why": "..."}

## score — craft quality as a reference (1–5)
- **5 — standout**: portfolio-grade; striking idea, excellent type and layout, polished finish. You'd show it as a benchmark.
- **4 — strong**: clearly professional and distinctive; worth saving.
- **3 — solid**: competent, nothing special, or a generic template look.
- **2 — weak**: dated, cluttered, poor type or hierarchy, low polish.
- **1 — not useful**: unreadable, broken, nearly empty, or no real design to see.
The catalogue is already curated, so most land at 3–4. Still spread the scores: aim for roughly 12 % 5, 33 % 4, 37 % 3, 13 % 2, 5 % 1. Judge the DESIGN (composition, typography, colour, finish, idea), not the brand's fame.

## modern — how current the aesthetic feels for 2026 (1–5)
5 = right at the front of current design (refined motion-era type, bold minimal systems, glass/gradient/3D done tastefully, editorial grids); 3 = neutral/timeless; 1 = clearly dated. A deliberate retro look can still be modern if it's executed in a current way. Spread this score too (roughly 20 % 5, 35 % 4, 30 % 3, 15 % 1–2): a clean but ordinary current look is a 3 or 4, not a 5.

## conf
"high" if the picture shows enough to judge. "low" if it's a [video] frame caught mid-transition, mostly blank, tiny, or cropped so you can't judge — then score from what IS visible plus the title/description, and lean to 3 rather than punishing.

## why — max 12 words: the main reason.

Use the design id exactly as written in index.json. Rate every design on every sheet you're given.

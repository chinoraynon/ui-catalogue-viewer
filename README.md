# UI Catalogue Viewer

**Open the viewer:** https://chinoraynon.github.io/ui-catalogue-viewer/

A searchable viewer for the [ui-catalogue](https://github.com/Danil0v3s/ui-catalogue) design collection, made to browse on an iPad.

This repository holds only the viewer and its index. Every image and video loads from the original repository, and every design belongs to its credited creator or to the company that makes the app.

- **Use for** filter: digital ads & social, launch & promo videos, logos & brand identity, posters, icons, motion graphics, websites, app screens, dashboards, decks and UI components (from each design's section, category and tags).
- **Style** filter: modern & glossy, minimal, bold type, 3D, dark & techy, playful, editorial, retro, tactile, experimental.
- **Best picks:** Claude reviewed the poster image of every ads, launch-video and logo/brand design (776 so far) and scored its craft (★1–5) and how modern it looks. Sort by *Best picks* or *Most modern*, or show ★4–5 only. For videos the score comes from one frame, so low-confidence ones are kept near ★3. Rules and rubric are in `tools/`; scores in `ratings.jsonl`; filters are built into `extra.js` by `tools/build_extra.py`.
- **Boards:** ♥ adds to *Saved*, **＋** adds to any named board (e.g. "Client X ad"). Write a note on each item, copy the list, download a contact-sheet PNG, or **Send to BoardCraft**: give each item a section (*For:* Mood, Lighting, Colour, Camera & composition, Motion & timing, Materials & texture, Typography, Layout & UI, Characters, Props & set, or your own), tick the ones to send, and pick a new or existing BoardCraft project. Each section becomes a heading with its pictures under it; existing headings are reused, new ones go to the right of what is there, and references already on the board are skipped (works through BoardCraft's sync repository; uses BoardCraft's sync settings on the same device, or asks once for the repository and token).
- **Links remember the view:** filters, sort, search and the open item live in the address, so a bookmark or the **🔗 Link** button reopens exactly that view.
- **iPad / touch:** filters open as a pull-up sheet with a live count, buttons are finger-sized, swipe left/right between items (down to close), and long-press a card to preview its video in place.
- Data saver is on by default: videos download only when you tap play.
- Saved designs and settings are kept in the browser on each device.

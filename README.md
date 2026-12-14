# UI Catalogue Viewer

**Open the viewer:** https://chinoraynon.github.io/ui-catalogue-viewer/

A searchable viewer for the [ui-catalogue](https://github.com/Danil0v3s/ui-catalogue) design collection, made to browse on an iPad.

This repository holds only the viewer and its index. Every image and video loads from the original repository, and every design belongs to its credited creator or to the company that makes the app.

- **Use for** filter: digital ads & social, launch & promo videos, logos & brand identity, posters, icons, motion graphics, websites, app screens, dashboards, decks and UI components (from each design's section, category and tags).
- **Style** filter: modern & glossy, minimal, bold type, 3D, dark & techy, playful, editorial, retro, tactile, experimental.
- **Best picks:** Claude reviewed the poster image of every ads, launch-video and logo/brand design (776 so far) and scored its craft (★1–5) and how modern it looks. Sort by *Best picks* or *Most modern*, or show ★4–5 only. For videos the score comes from one frame, so low-confidence ones are kept near ★3. Rules and rubric are in `tools/`; scores in `ratings.jsonl`; filters are built into `extra.js` by `tools/build_extra.py`.
- Data saver is on by default: videos download only when you tap play.
- Saved designs and settings are kept in the browser on each device.

/* RefBoards — named reference boards with notes, shared by the C++ 3D Styles and UI Catalogue viewers.
   Same file in both repos. Boards live in localStorage under "<app>.boards".

   RefBoards.init({
     app: "cpp3d" | "uicat",
     item(key)  -> { key, title, sub, thumb, link } | null    // describe one saved item
     open(key, keys)                                            // open an item (keys = the board's items, for prev/next)
     legacySaved: [keys]                                        // old ♥ list, moved into the "Saved" board once
   })
   RefBoards.isSaved(key) / toggleSaved(key) — the ♥ button = the "Saved" board
   RefBoards.picker(key, anchorEl)  — choose boards for an item
   RefBoards.render(host)           — the Boards tab
   RefBoards.boardsOf(key)          — names of boards holding the item
*/
(function () {
  "use strict";
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  let O, KEY, boards = [], openBoard = null, host = null;

  const css = `
.rb-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.rb-tile{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden;cursor:pointer;text-align:left;padding:0;color:var(--ink)}
.rb-tile:hover{border-color:var(--accent)}
.rb-col{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;aspect-ratio:16/10;background:var(--chip);gap:2px}
.rb-col img{width:100%;height:100%;object-fit:cover;display:block}
.rb-tile .rb-m{padding:9px 12px 11px}.rb-tile b{display:block;font-size:14px}.rb-tile small{color:var(--muted)}
.rb-new{display:grid;place-items:center;border:2px dashed var(--line);border-radius:12px;min-height:180px;color:var(--muted);background:none;font-size:15px}
.rb-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.rb-head h2{margin:0;font-size:20px;cursor:text}
.rb-head .sp{flex:1}
.rb-btn{border:1px solid var(--line);background:var(--card);border-radius:8px;padding:7px 12px;font-size:13px;color:var(--ink)}
.rb-btn.primary{background:var(--accent);color:var(--accent-ink);border-color:var(--accent);font-weight:600}
.rb-btn.danger{color:#ff6b6b}
.rb-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--thumb,260px),1fr));gap:14px}
.rb-it{background:var(--card);border:1px solid var(--line);border-radius:10px;overflow:hidden;display:flex;flex-direction:column}
.rb-it .rb-th{aspect-ratio:16/10;background:var(--chip);cursor:pointer;position:relative}
.rb-it .rb-th img{width:100%;height:100%;object-fit:cover;display:block}
.rb-it .rb-x{position:absolute;top:6px;right:6px;border:0;background:rgba(0,0,0,.7);color:#fff;border-radius:50%;width:28px;height:28px}
.rb-it .rb-t{padding:8px 10px 2px;font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rb-it .rb-s{padding:0 10px;color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rb-it textarea{margin:8px 10px 10px;min-height:52px;resize:vertical;font:inherit;font-size:13px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:7px;padding:6px 8px}
.rb-pop{position:fixed;z-index:120;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:10px;width:270px;max-height:70vh;overflow:auto;color:var(--ink)}
.rb-pop h5{margin:2px 4px 8px;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.rb-pop label{display:flex;align-items:center;gap:10px;padding:8px 6px;border-radius:7px;cursor:pointer;font-size:14px}
.rb-pop label:hover{background:var(--chip)}
.rb-pop input[type=checkbox]{width:18px;height:18px;accent-color:var(--accent)}
.rb-pop form{display:flex;gap:6px;margin-top:6px}
.rb-pop form input{flex:1;min-width:0}
.rb-shade{position:fixed;inset:0;z-index:119}
.rb-dlg{position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:16px}
.rb-dlg>div{background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:14px;max-width:460px;width:100%;padding:18px 20px}
.rb-dlg h3{margin:0 0 8px}.rb-dlg p{color:var(--muted);font-size:13px;margin:0 0 10px}
.rb-dlg input{width:100%;margin-bottom:8px}
.rb-dlg .rb-row{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}
.rb-prog{font-size:13px;color:var(--muted);margin-top:8px}
`;

  function load() {
    try { boards = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { boards = []; }
    if (!Array.isArray(boards)) boards = [];
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(boards)); } catch {} window.dispatchEvent(new Event("refboards-change")); }
  const savedBoard = () => {
    let b = boards.find(b => b.saved);
    if (!b) { b = { id: uid(), name: "Saved", saved: true, created: Date.now(), items: [] }; boards.unshift(b); }
    return b;
  };
  const has = (b, k) => b.items.some(i => i.k === k);
  function add(b, k) { if (!has(b, k)) { b.items.unshift({ k, note: "", t: Date.now() }); b.updated = Date.now(); } }
  function remove(b, k) { b.items = b.items.filter(i => i.k !== k); b.updated = Date.now(); }

  const API = {
    init(opts) {
      O = opts; KEY = opts.app + ".boards";
      const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      load();
      if (!boards.length && opts.legacySaved && opts.legacySaved.length) {
        const b = savedBoard(); for (const k of opts.legacySaved.slice().reverse()) add(b, String(k)); save();
      }
    },
    isSaved(k) { k = String(k); return boards.some(b => b.saved && has(b, k)); },
    inAny(k) { k = String(k); return boards.some(b => has(b, k)); },
    boardsOf(k) { k = String(k); return boards.filter(b => has(b, k)).map(b => b.name); },
    toggleSaved(k) { k = String(k); const b = savedBoard(); has(b, k) ? remove(b, k) : add(b, k); save(); return has(b, k); },
    noteOf(k) { k = String(k); for (const b of boards) { const i = b.items.find(i => i.k === k && i.note); if (i) return i.note; } return ""; },
    picker(k, anchor) {
      k = String(k);
      document.querySelectorAll(".rb-pop,.rb-shade").forEach(e => e.remove());
      if (!boards.length) { savedBoard(); save(); }
      const shade = document.createElement("div"); shade.className = "rb-shade";
      const pop = document.createElement("div"); pop.className = "rb-pop";
      const draw = () => {
        pop.innerHTML = `<h5>Add to boards</h5>` + boards.map(b => `<label><input type="checkbox" data-b="${b.id}" ${has(b, k) ? "checked" : ""}> ${esc(b.name)} <small style="margin-left:auto;color:var(--muted)">${b.items.length}</small></label>`).join("") +
          `<form><input placeholder="New board name…" maxlength="60"><button class="rb-btn primary">Add</button></form>`;
        pop.querySelectorAll("[data-b]").forEach(c => c.onchange = () => { const b = boards.find(x => x.id === c.dataset.b); c.checked ? add(b, k) : remove(b, k); save(); });
        pop.querySelector("form").onsubmit = e => { e.preventDefault(); const v = pop.querySelector("form input").value.trim(); if (!v) return; const b = { id: uid(), name: v, created: Date.now(), items: [] }; boards.push(b); add(b, k); save(); draw(); };
      };
      draw();
      const close = () => { pop.remove(); shade.remove(); };
      shade.onclick = close;
      document.body.append(shade, pop);
      const r = anchor ? anchor.getBoundingClientRect() : { left: innerWidth / 2 - 135, bottom: innerHeight / 3, top: 0 };
      const w = 270, x = Math.max(8, Math.min(innerWidth - w - 8, r.left));
      let y = r.bottom + 6; if (y + pop.offsetHeight > innerHeight - 8) y = Math.max(8, r.top - pop.offsetHeight - 6);
      pop.style.left = x + "px"; pop.style.top = y + "px";
      return close;
    },
    get open() { return openBoard; },
    set open(id) { openBoard = id; },
    render(h) { host = h; openBoard && boards.find(b => b.id === openBoard) ? drawBoard() : drawList(); },
    boards: () => boards,
    find: id => boards.find(b => b.id === id),
  };

  function drawList() {
    openBoard = null;
    host.innerHTML = `<div class="rb-head"><h2 style="cursor:default">Boards</h2><span style="color:var(--muted)">${boards.length} boards · ♥ adds to "Saved", ＋ adds to any board</span></div>
      <div class="rb-list">${boards.map(b => {
        const th = b.items.slice(0, 4).map(i => O.item(i.k)).filter(Boolean);
        return `<button class="rb-tile" data-open="${b.id}"><div class="rb-col">${[0, 1, 2, 3].map(j => th[j] ? `<img loading="lazy" src="${esc(th[j].thumb)}" alt="">` : "<span></span>").join("")}</div>
          <div class="rb-m"><b>${b.saved ? "♥ " : ""}${esc(b.name)}</b><small>${b.items.length} item${b.items.length === 1 ? "" : "s"}</small></div></button>`;
      }).join("")}<button class="rb-new" id="rbNew">＋ New board</button></div>`;
    host.querySelectorAll("[data-open]").forEach(t => t.onclick = () => { openBoard = t.dataset.open; API.onNav?.(); drawBoard(); });
    host.querySelector("#rbNew").onclick = () => ask("New board", "Name it after the project or the look, e.g. “Client X ad” or “Night lighting refs”.", "", v => {
      const b = { id: uid(), name: v, created: Date.now(), items: [] }; boards.push(b); save(); openBoard = b.id; API.onNav?.(); drawBoard();
    });
  }

  function drawBoard() {
    const b = boards.find(x => x.id === openBoard); if (!b) return drawList();
    const items = b.items.map(i => ({ i, d: O.item(i.k) })).filter(x => x.d);
    host.innerHTML = `<div class="rb-head"><button class="rb-btn" id="rbBack">← Boards</button><h2 id="rbName" title="Rename">${esc(b.name)}</h2><span style="color:var(--muted)">${items.length} items</span><span class="sp"></span>
      <button class="rb-btn" id="rbSheet" ${items.length ? "" : "disabled"}>⤓ Contact sheet</button>
      <button class="rb-btn" id="rbMd" ${items.length ? "" : "disabled"}>Copy list</button>
      <button class="rb-btn primary" id="rbBC" ${items.length ? "" : "disabled"}>Send to BoardCraft</button>
      ${b.saved ? "" : '<button class="rb-btn danger" id="rbDel">Delete board</button>'}</div>
      ${items.length ? `<div class="rb-items">${items.map(({ i, d }) => `<div class="rb-it" data-k="${esc(i.k)}">
        <div class="rb-th" data-go="${esc(i.k)}"><img loading="lazy" src="${esc(d.thumb)}" alt=""><button class="rb-x" data-rm="${esc(i.k)}" title="Remove from board">✕</button></div>
        <div class="rb-t" title="${esc(d.title)}">${esc(d.title)}</div><div class="rb-s">${esc(d.sub || "")}</div>
        <textarea data-note="${esc(i.k)}" placeholder="Note — what to take from it…">${esc(i.note)}</textarea></div>`).join("")}</div>`
        : `<div style="color:var(--muted);text-align:center;padding:60px 20px">This board is empty. Open any item and press <b>＋ Board</b>, or ♥ to add it to Saved.</div>`}`;
    host.querySelector("#rbBack").onclick = () => { openBoard = null; API.onNav?.(); drawList(); };
    host.querySelector("#rbName").onclick = () => ask("Rename board", "", b.name, v => { b.name = v; save(); drawBoard(); });
    host.querySelector("#rbDel")?.addEventListener("click", () => { if (confirm(`Delete the board “${b.name}”? The items stay in the catalogue.`)) { boards = boards.filter(x => x !== b); save(); openBoard = null; API.onNav?.(); drawList(); } });
    host.querySelectorAll("[data-go]").forEach(e => e.onclick = ev => { if (ev.target.closest("[data-rm]")) return; O.open(e.dataset.go, items.map(x => x.i.k)); });
    host.querySelectorAll("[data-rm]").forEach(e => e.onclick = ev => { ev.stopPropagation(); remove(b, e.dataset.rm); save(); drawBoard(); });
    host.querySelectorAll("[data-note]").forEach(t => { let tm; t.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { const it = b.items.find(i => i.k === t.dataset.note); if (it) { it.note = t.value; b.updated = Date.now(); save(); } }, 300); }; });
    host.querySelector("#rbSheet")?.addEventListener("click", () => contactSheet(b, items));
    host.querySelector("#rbMd")?.addEventListener("click", () => {
      const md = `# ${b.name}\n\n` + items.map(({ i, d }) => `- **${d.title}**${d.sub ? " — " + d.sub : ""}${i.note ? "\n  Note: " + i.note : ""}\n  ${d.link}`).join("\n");
      (navigator.clipboard?.writeText(md) || Promise.reject()).then(() => flash("#rbMd", "Copied ✓"), () => prompt("Copy this:", md));
    });
    host.querySelector("#rbBC")?.addEventListener("click", () => sendToBoardCraft(b, items));
  }

  function flash(sel, txt) { const e = host.querySelector(sel); if (!e) return; const o = e.textContent; e.textContent = txt; setTimeout(() => e.textContent = o, 1500); }
  function ask(title, hint, value, done) {
    const d = document.createElement("div"); d.className = "rb-dlg";
    d.innerHTML = `<div><h3>${esc(title)}</h3>${hint ? `<p>${esc(hint)}</p>` : ""}<input value="${esc(value)}" maxlength="60"><div class="rb-row"><button class="rb-btn" data-c>Cancel</button><button class="rb-btn primary" data-ok>OK</button></div></div>`;
    document.body.appendChild(d);
    const inp = d.querySelector("input"); inp.focus(); inp.select();
    const ok = () => { const v = inp.value.trim(); if (v) { d.remove(); done(v); } };
    d.querySelector("[data-ok]").onclick = ok; d.querySelector("[data-c]").onclick = () => d.remove();
    inp.onkeydown = e => { if (e.key === "Enter") ok(); if (e.key === "Escape") d.remove(); };
  }

  /* ---------- images ---------- */
  function loadImg(src) {
    return new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = rej; im.src = src; });
  }
  function fitDraw(ctx, im, x, y, w, h, cover) {
    const s = cover ? Math.max(w / im.width, h / im.height) : Math.min(w / im.width, h / im.height);
    const dw = im.width * s, dh = im.height * s;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); ctx.restore();
  }
  async function toJpeg(src, max) {
    const im = await loadImg(src);
    const s = Math.min(1, max / Math.max(im.width, im.height));
    const c = document.createElement("canvas"); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return { url: c.toDataURL("image/jpeg", 0.85), w: c.width, h: c.height };
  }
  function wrap(ctx, text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let line = "";
    for (const w of words) { const t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  }
  async function contactSheet(b, items) {
    const btn = host.querySelector("#rbSheet"); btn.disabled = true; btn.textContent = "Making…";
    const COLS = Math.min(items.length, items.length <= 4 ? 2 : items.length <= 9 ? 3 : 4), CW = 640, IH = 360, TXT = 92, PAD = 24, HEAD = 90;
    const rows = Math.ceil(items.length / COLS);
    const c = document.createElement("canvas"); c.width = PAD + COLS * (CW + PAD); c.height = HEAD + rows * (IH + TXT + PAD) + PAD;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#141416"; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fff"; ctx.font = "bold 36px Segoe UI, system-ui, sans-serif"; ctx.fillText(b.name, PAD, 56);
    ctx.fillStyle = "#8d8d95"; ctx.font = "18px Segoe UI, system-ui, sans-serif"; ctx.fillText(`${items.length} references · ${new Date().toLocaleDateString()}`, PAD, 80);
    for (let j = 0; j < items.length; j++) {
      const { i, d } = items[j], x = PAD + (j % COLS) * (CW + PAD), y = HEAD + Math.floor(j / COLS) * (IH + TXT + PAD);
      ctx.fillStyle = "#222226"; ctx.fillRect(x, y, CW, IH);
      try { fitDraw(ctx, await loadImg(d.thumb), x, y, CW, IH, false); } catch { ctx.fillStyle = "#666"; ctx.fillText("(image unavailable)", x + 20, y + 40); }
      ctx.fillStyle = "#fff"; ctx.font = "bold 20px Segoe UI, system-ui, sans-serif"; ctx.fillText(wrap(ctx, d.title, CW)[0], x, y + IH + 28);
      ctx.fillStyle = "#b9b9c0"; ctx.font = "16px Segoe UI, system-ui, sans-serif";
      const lines = [...(d.sub ? [d.sub] : []), ...(i.note ? wrap(ctx, "✎ " + i.note, CW) : [])].slice(0, 3);
      lines.forEach((l, n) => ctx.fillText(l, x, y + IH + 52 + n * 20));
    }
    c.toBlob(bl => {
      const a = document.createElement("a"); a.href = URL.createObjectURL(bl);
      a.download = b.name.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") + "-contact-sheet.png"; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      btn.disabled = false; btn.textContent = "⤓ Contact sheet";
    }, "image/png");
  }

  /* ---------- BoardCraft ---------- */
  // BoardCraft syncs projects through the owner's private GitHub repo: boards/<id>.project.json + boards/<id>.board.json.
  // The BoardCraft web app on this same site keeps its sync settings in localStorage "bc-sync" ({repo, token});
  // if it isn't set up on this device, the viewer asks for the same two values once and keeps them under "refboards.bc".
  const bcCfg = () => {
    for (const k of ["bc-sync", "refboards.bc"]) { try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c?.repo && c?.token) return c; } catch {} }
    return null;
  };
  async function gh(cfg, method, path, body) {
    const r = await fetch(`https://api.github.com/repos/${cfg.repo}${path}`, { method, cache: "no-store",
      headers: { authorization: `Bearer ${cfg.token}`, accept: "application/vnd.github+json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) { let m = "GitHub answered " + r.status; try { m = (await r.json()).message || m; } catch {} throw new Error(r.status === 401 ? "The GitHub token isn't valid any more." : r.status === 404 ? "Repository not found, or the token can't see it." : r.status === 403 ? "The token isn't allowed to save to this repository (needs Contents: Read and write)." : m); }
    return r.json();
  }
  const b64 = text => { const bytes = new TextEncoder().encode(text); let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };

  function sendToBoardCraft(b, items) {
    const cfg = bcCfg();
    if (!cfg) {
      const d = document.createElement("div"); d.className = "rb-dlg";
      d.innerHTML = `<div><h3>Connect BoardCraft</h3><p>Boards are sent through BoardCraft's GitHub sync. Use the same repository and token as in BoardCraft's <b>Sync settings</b> (the token needs <i>Contents: Read and write</i>). They're kept only in this browser.</p>
        <input id="rbRepo" placeholder="your-name/boardcraft-boards" value="chinoraynon/boardcraft-boards"><input id="rbTok" type="password" placeholder="GitHub token (github_pat_…)">
        <div class="rb-row"><button class="rb-btn" data-c>Cancel</button><button class="rb-btn primary" data-ok>Save and send</button></div></div>`;
      document.body.appendChild(d);
      d.querySelector("[data-c]").onclick = () => d.remove();
      d.querySelector("[data-ok]").onclick = () => {
        const repo = d.querySelector("#rbRepo").value.trim(), token = d.querySelector("#rbTok").value.trim();
        if (!repo.includes("/") || !token) return;
        localStorage.setItem("refboards.bc", JSON.stringify({ repo, token })); d.remove(); sendToBoardCraft(b, items);
      };
      return;
    }
    const d = document.createElement("div"); d.className = "rb-dlg";
    d.innerHTML = `<div><h3>Send “${esc(b.name)}” to BoardCraft</h3><p>Makes a new moodboard project with ${items.length} pictures, their titles, your notes and links. It appears in BoardCraft (PC and iPad) at its next sync.</p><div class="rb-prog" id="rbProg"></div>
      <div class="rb-row"><button class="rb-btn" data-c>Cancel</button><button class="rb-btn primary" data-ok>Send</button></div></div>`;
    document.body.appendChild(d);
    const prog = t => d.querySelector("#rbProg").textContent = t;
    d.querySelector("[data-c]").onclick = () => d.remove();
    d.querySelector("[data-ok]").onclick = async () => {
      const okb = d.querySelector("[data-ok]"); okb.disabled = true;
      try {
        const COLS = 4, W = 420, GAP = 40, cards = [];
        const id = uid(), now = Date.now();
        cards.push({ id: uid(), type: "label", x: 0, y: -110, w: 900, z: 1, text: b.name, color: "#303b4b" });
        let colY = Array(COLS).fill(0), cover;
        for (let j = 0; j < items.length; j++) {
          prog(`Preparing picture ${j + 1} of ${items.length}…`);
          const { i, d: it } = items[j];
          let img; try { img = await toJpeg(it.thumb, 1000); } catch { img = null; }
          const col = colY.indexOf(Math.min(...colY));
          const h = img ? Math.round(W * img.h / img.w) : 240;
          const x = col * (W + GAP);
          const info = [it.sub && `<b>${esc(it.sub)}</b>`, i.note && "✎ " + esc(i.note), `<span style="font-size:11px">${esc(it.link)}</span>`].filter(Boolean).join("<br>");
          if (img) { cards.push({ id: uid(), type: "image", x, y: colY[col], w: W, h, z: 2 * j + 2, src: img.url, caption: it.title, strokes: [] }); if (!cover) cover = (await toJpeg(img.url, 360)).url; }
          else cards.push({ id: uid(), type: "label", x, y: colY[col], w: W, z: 2 * j + 2, text: it.title, color: "#303b4b" });
          const top = colY[col] + (img ? h + 44 : 50);
          cards.push({ id: uid(), type: "note", x, y: top, w: W, z: 2 * j + 3, text: info, color: i.note ? "#fff3bf" : "#eef1f5" });
          colY[col] = top + (i.note ? 130 : 95) + GAP;
        }
        const board = { id, cards, strokes: [], view: { x: 80, y: 160, z: 0.6 }, chat: [], rev: 1 };
        const project = { id, name: b.name, color: "#3d74e8", kind: "moodboard", created: now, updated: now, count: cards.length, ...(cover ? { cover } : {}) };
        prog("Checking the repository…");
        const repo = await gh(cfg, "GET", "");
        const branch = repo.default_branch || "main";
        prog("Uploading the board…");
        await gh(cfg, "PUT", `/contents/boards/${id}.board.json`, { message: `Add “${b.name}” from ${O.app === "cpp3d" ? "C++ 3D Styles" : "UI Catalogue"} viewer`, content: b64(JSON.stringify(board)), branch });
        await gh(cfg, "PUT", `/contents/boards/${id}.project.json`, { message: `Add “${b.name}” from viewer`, content: b64(JSON.stringify(project, null, 1)), branch });
        prog(`Sent ✓ — open BoardCraft and it will appear as “${b.name}” after its next sync.`);
        okb.textContent = "Done"; okb.disabled = false; okb.onclick = () => d.remove(); d.querySelector("[data-c]").remove();
      } catch (e) {
        prog("Couldn't send: " + e.message);
        if (/token|not found/i.test(e.message)) localStorage.removeItem("refboards.bc");
        okb.disabled = false;
      }
    };
  }

  /* ---------- touch helpers (shared by both viewers) ---------- */
  // swipe(el, {left, right, down}) — horizontal swipes go to left/right, a downward swipe to down.
  // Ignores swipes that start on a slider, the player timeline or anything marked data-noswipe.
  API.swipe = (el, h) => {
    let x0, y0, t0, ok;
    el.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) { ok = false; return; }
      ok = !e.target.closest("input,textarea,select,[data-noswipe],.scrub");
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    el.addEventListener("touchend", e => {
      if (!ok) return; ok = false;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Date.now() - t0 > 700) return;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) (dx < 0 ? h.left : h.right)?.();
      else if (dy > 90 && dy > Math.abs(dx) * 1.6) h.down?.();
    }, { passive: true });
  };
  // longPress(el, fn) — fn(el) after a 450 ms hold without moving; the click that follows is swallowed.
  API.longPress = (el, fn) => {
    let t, x0, y0, fired = false;
    const stop = () => clearTimeout(t);
    el.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      fired = false; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      t = setTimeout(() => { fired = true; navigator.vibrate?.(15); fn(el); }, 450);
    }, { passive: true });
    el.addEventListener("touchmove", e => { if (Math.hypot(e.touches[0].clientX - x0, e.touches[0].clientY - y0) > 10) stop(); }, { passive: true });
    el.addEventListener("touchend", stop); el.addEventListener("touchcancel", stop);
    el.addEventListener("click", e => { if (fired) { e.preventDefault(); e.stopImmediatePropagation(); fired = false; } }, true);
    el.addEventListener("contextmenu", e => e.preventDefault());
  };
  API.isTouch = matchMedia("(hover: none) and (pointer: coarse)").matches;

  window.RefBoards = API;
})();

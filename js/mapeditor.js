// Editor de mapas personalizados.
// Se pinta el terreno casilla a casilla (o se dejan huecos) y se añaden detalles a cada zona:
// nombre, lugar especial, salidas, castillos de cada casa, fin de la tormenta, guarida de la bestia,
// comunidad, recursos y peligro. Los mapas se guardan en el navegador y se comparten con un código.

const MAXW = 10, MAXH = 8, MINS = 2;
let D = null; // dependencias que pasa app.js
let ed = null; // mapa en edición: { id, name, w, h, cells, beasts }
let tool = "paint", brush = "forest", sel = -1, painting = false;

const T = (es, en) => (D.lang() === "es" ? es : en);
const blank = (b = "meadow") => ({ b });
const uid = () => "m" + Math.random().toString(36).slice(2, 9);

export function initMapEditor(deps) {
  D = deps;
  const root = document.getElementById("mapEd");
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onInput);
  root.addEventListener("keydown", (e) => { if (e.key === "Escape") closeEditor(); });
}

// ---------- abrir / cerrar ----------
export function openEditor(map) {
  const biomes = D.biomes();
  ed = map ? JSON.parse(JSON.stringify(map)) : { id: uid(), name: T("Mi mapa", "My map"), w: 5, h: 4, cells: [], beasts: true };
  if (!ed.cells.length) randomize(true);
  brush = Object.keys(biomes)[0]; tool = "paint"; sel = -1;
  render();
  const root = document.getElementById("mapEd");
  root.hidden = false; document.body.style.overflow = "hidden";
  root.querySelector("#meName").focus();
}
function closeEditor() {
  document.getElementById("mapEd").hidden = true; document.body.style.overflow = "";
  D.onClose();
}

// ---------- terreno al azar (manchas de bioma, como el generador del juego) ----------
function randomize(keepSize) {
  const ids = Object.keys(D.biomes()).filter((b) => b !== "lake" && b !== "swamp");
  const water = Object.keys(D.biomes()).filter((b) => b === "lake" || b === "swamp");
  if (!keepSize) { ed.w = 3 + Math.floor(Math.random() * 4); ed.h = 3 + Math.floor(Math.random() * 3); }
  const seeds = Array.from({ length: Math.max(3, Math.round((ed.w * ed.h) / 3)) }, (_, i) => ({ x: Math.random() * ed.w, y: Math.random() * ed.h, b: i === 0 && water.length ? water[0] : ids[Math.floor(Math.random() * ids.length)] }));
  ed.cells = [];
  for (let y = 0; y < ed.h; y++) for (let x = 0; x < ed.w; x++) {
    const s = seeds.map((s2) => [s2, Math.hypot(s2.x - x - 0.5, s2.y - y - 0.5) + Math.random() * 0.4]).sort((a, b) => a[1] - b[1])[0][0];
    ed.cells.push(blank(s.b));
  }
  sel = -1;
}
function resize(w, h) {
  w = Math.max(MINS, Math.min(MAXW, w)); h = Math.max(MINS, Math.min(MAXH, h));
  const cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push(x < ed.w && y < ed.h ? ed.cells[y * ed.w + x] : blank(brush !== "void" ? brush : Object.keys(D.biomes())[0]));
  ed.w = w; ed.h = h; ed.cells = cells; sel = -1;
}

// ---------- pintar ----------
function cellAt(e) {
  const svg = document.getElementById("meGrid"), r = svg.getBoundingClientRect();
  const x = Math.floor(((e.clientX - r.left) / r.width) * ed.w), y = Math.floor(((e.clientY - r.top) / r.height) * ed.h);
  return x >= 0 && y >= 0 && x < ed.w && y < ed.h ? y * ed.w + x : -1;
}
function applyBrush(i) {
  if (i < 0) return;
  const c = ed.cells[i];
  if (brush === "void") { if (c.v) return; ed.cells[i] = { b: c.b, v: true }; }
  else { if (!c.v && c.b === brush) return; c.b = brush; delete c.v; }
  drawGrid();
}
function bindGrid() {
  const svg = document.getElementById("meGrid");
  svg.addEventListener("pointerdown", (e) => {
    const i = cellAt(e); if (i < 0) return;
    if (tool === "paint") { painting = true; svg.setPointerCapture(e.pointerId); applyBrush(i); }
    else { sel = i; renderSide(); drawGrid(); }
  });
  svg.addEventListener("pointermove", (e) => { if (painting) applyBrush(cellAt(e)); });
  const stop = () => { if (painting) { painting = false; D.tick(); } };
  svg.addEventListener("pointerup", stop); svg.addEventListener("pointercancel", stop);
}

// ---------- dibujo ----------
const HOUSE_COL = ["#e24b4b", "#4f8cff", "#f2c14e", "#3fb68b", "#b06cff", "#ff8a3d", "#5fd0e0", "#d9d9d9"];
function drawGrid() {
  const biomes = D.biomes(), places = D.places();
  const W = ed.w * 100, H = ed.h * 100;
  const cells = ed.cells.map((c, i) => {
    const x = (i % ed.w) * 100, y = Math.floor(i / ed.w) * 100;
    if (c.v) return `<g class="mev"><rect x="${x}" y="${y}" width="100" height="100"/><path d="M${x + 20} ${y + 20}l60 60M${x + 80} ${y + 20}l-60 60"/></g>`;
    const b = biomes[c.b] || Object.values(biomes)[0];
    const art = D.bioArt(c.b), name = c.n && c.n.trim() ? c.n.trim() : b.n[D.lang()];
    const marks = [];
    if (c.s) marks.push(["flag", "#7fe3a0"]);
    if (c.sp && places[c.sp]) marks.push([places[c.sp].icon, "#ffd76a"]);
    if (c.l) marks.push(["paw", "#ff7a6b"]);
    if (c.e) marks.push(["target", "#c78bff"]);
    if (c.c) marks.push(["users", "#6fc2ff"]);
    if (c.d) marks.push(["alert", "#ff4b3a"]);
    if (c.r === 1.7) marks.push(["plus", "#7ed46b"]);
    if (c.r === 0.4) marks.push(["minus", "#c9a46a"]);
    const mk = marks.slice(0, 4).map(([ic, col], k) => `<g transform="translate(${x + 14 + k * 22} ${y + 84})"><circle r="10" fill="rgba(0,0,0,.72)" stroke="${col}" stroke-width="2"/><use href="#i-${ic}" x="-6.5" y="-6.5" width="13" height="13" style="color:${col}"/></g>`).join("");
    const castle = c.home ? `<g transform="translate(${x + 80} ${y + 30})"><path d="M-12 12V-6h5v5h4v-5h6v5h4v-5h5V12z" fill="${HOUSE_COL[(c.home - 1) % 8]}" stroke="#000" stroke-width="1.5"/><text y="9" class="meh">${c.home}</text></g>` : "";
    return `<g class="mec${i === sel ? " sel" : ""}"><rect x="${x}" y="${y}" width="100" height="100" fill="${b.c}"/>${art ? `<g transform="translate(${x + 30} ${y + 34}) scale(1.15)" opacity=".8">${art}</g><g transform="translate(${x + 62} ${y + 50})" opacity=".7">${art}</g>` : ""}<text x="${x + 6}" y="${y + 15}" class="men">${D.esc(name.slice(0, 18))}</text>${castle}${mk}</g>`;
  }).join("");
  const grid = `<path class="megl" d="${Array.from({ length: ed.w - 1 }, (_, i) => `M${(i + 1) * 100} 0V${H}`).join("")}${Array.from({ length: ed.h - 1 }, (_, i) => `M0 ${(i + 1) * 100}H${W}`).join("")}"/>`;
  const svg = document.getElementById("meGrid");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = cells + grid + (sel >= 0 ? `<rect class="mesel" x="${(sel % ed.w) * 100 + 3}" y="${Math.floor(sel / ed.w) * 100 + 3}" width="94" height="94" rx="8"/>` : "");
  const st = stats();
  document.getElementById("meStats").textContent = T(`${st.zones} zonas · ${st.spawn} salidas · ${st.special} lugares especiales`, `${st.zones} zones · ${st.spawn} spawns · ${st.special} special places`);
}
function stats() {
  const live = ed.cells.filter((c) => !c.v);
  return { zones: live.length, spawn: live.filter((c) => c.s).length, special: live.filter((c) => c.sp).length };
}

function render() {
  const root = document.getElementById("mapEd"), biomes = D.biomes();
  root.querySelector("#meBody").innerHTML = `
    <div class="metop">
      <label class="mef"><span>${T("Nombre del mapa", "Map name")}</span><input id="meName" maxlength="32" value="${D.esc(ed.name)}"></label>
      <div class="mef"><span>${T("Tamaño", "Size")}</span><div class="mesz">
        <button type="button" class="iconbtn" data-sz="w-">−</button><b id="meW">${ed.w}</b><button type="button" class="iconbtn" data-sz="w+">+</button>
        <em>×</em>
        <button type="button" class="iconbtn" data-sz="h-">−</button><b id="meH">${ed.h}</b><button type="button" class="iconbtn" data-sz="h+">+</button>
      </div></div>
      <div class="mebtns"><button type="button" class="btn" data-act="random">${D.icon("shuffle")}${T("Terreno al azar", "Random terrain")}</button><button type="button" class="btn" data-act="clear">${T("Vaciar detalles", "Clear details")}</button></div>
    </div>
    <div class="seg metools" role="group">
      <button type="button" data-tool="paint" aria-pressed="${tool === "paint"}">${T("Pintar terreno", "Paint terrain")}</button>
      <button type="button" data-tool="detail" aria-pressed="${tool === "detail"}">${T("Detalles de una zona", "Zone details")}</button>
    </div>
    <div class="mewrap">
      <div class="mestage"><svg id="meGrid" class="megrid" role="img" aria-label="${T("Mapa en edición", "Map being edited")}"></svg><small id="meStats" class="mestats"></small></div>
      <aside class="meside" id="meSide"></aside>
    </div>
    <details class="meshare"><summary>${T("Compartir o importar un mapa", "Share or import a map")}</summary>
      <p>${T("Copia el código para pasárselo a quien quieras, o pega uno para cargar su mapa.", "Copy the code to send it to anyone, or paste one to load their map.")}</p>
      <textarea id="meCode" rows="3" spellcheck="false" placeholder="MVS1:…"></textarea>
      <div class="mebtns"><button type="button" class="btn" data-act="export">${D.icon("copy")}${T("Copiar código", "Copy code")}</button><button type="button" class="btn" data-act="import">${T("Cargar código", "Load code")}</button></div>
      <p class="mehint" id="meMsg" role="status"></p>
    </details>`;
  root.querySelector("#meFoot").innerHTML = `
    ${D.exists(ed.id) ? `<button type="button" class="btn danger" data-act="delete">${D.icon("trash")}${T("Borrar mapa", "Delete map")}</button>` : ""}
    <span class="sp"></span>
    <button type="button" class="btn" data-act="close">${T("Cancelar", "Cancel")}</button>
    <button type="button" class="btn main" data-act="save">${T("Guardar y usar", "Save and use")}</button>`;
  renderSide(); drawGrid(); bindGrid();
  void biomes;
}

function renderSide() {
  const side = document.getElementById("meSide"), biomes = D.biomes(), mode = D.mode();
  if (tool === "paint") {
    side.innerHTML = `<b>${T("Terreno", "Terrain")}</b><p class="mehint">${T("Elige un terreno y pinta arrastrando sobre el mapa. \"Vacío\" deja un hueco por donde no se puede pasar.", "Pick a terrain and drag over the map to paint. \"Empty\" leaves a gap nobody can cross.")}</p>
      <div class="mepal">${Object.entries(biomes).map(([k, b]) => `<button type="button" data-brush="${k}" aria-pressed="${brush === k}"><i style="background:${b.c}"></i>${D.esc(b.n[D.lang()])}</button>`).join("")}
      <button type="button" data-brush="void" aria-pressed="${brush === "void"}"><i class="void"></i>${T("Vacío", "Empty")}</button></div>
      <p class="mehint">${T("Después, en \"Detalles de una zona\", toca una casilla para ponerle nombre, salidas, castillos, lugares especiales y más.", "Then, in \"Zone details\", tap a square to add a name, spawns, castles, special places and more.")}</p>`;
    return;
  }
  if (sel < 0 || ed.cells[sel].v) {
    side.innerHTML = `<b>${T("Detalles", "Details")}</b><p class="mehint">${T("Toca una zona del mapa para editarla.", "Tap a zone on the map to edit it.")}</p>${legend()}`;
    return;
  }
  const c = ed.cells[sel], places = D.places();
  const placeOpts = Object.entries(places).filter(([, p]) => !p.modes || p.modes.includes(mode)).map(([k, p]) => `<option value="${k}"${c.sp === k ? " selected" : ""}>${D.esc(p[D.lang()])}</option>`).join("");
  const houses = D.houses();
  side.innerHTML = `<b>${T("Zona", "Zone")} ${sel % ed.w + 1}·${Math.floor(sel / ed.w) + 1}</b>
    <label class="mef"><span>${T("Nombre", "Name")}</span><input data-f="n" maxlength="24" placeholder="${D.esc((biomes[c.b] || {}).n ? biomes[c.b].n[D.lang()] : "")}" value="${D.esc(c.n || "")}"></label>
    <label class="mef"><span>${T("Terreno", "Terrain")}</span><select data-f="b">${Object.entries(biomes).map(([k, b]) => `<option value="${k}"${c.b === k ? " selected" : ""}>${D.esc(b.n[D.lang()])}</option>`).join("")}</select></label>
    <label class="mef"><span>${T("Lugar especial", "Special place")}</span><select data-f="sp"><option value="">${T("Ninguno", "None")}</option>${placeOpts}</select></label>
    <label class="mef"><span>${T("Recursos", "Resources")}</span><select data-f="r"><option value=""${!c.r ? " selected" : ""}>${T("Normales", "Normal")}</option><option value="1.7"${c.r === 1.7 ? " selected" : ""}>${T("Abundantes", "Plenty")}</option><option value="0.4"${c.r === 0.4 ? " selected" : ""}>${T("Escasos", "Scarce")}</option></select></label>
    ${houses ? `<label class="mef"><span>${T("Castillo de", "Castle of")}</span><select data-f="home"><option value="">${T("Ninguna casa", "No house")}</option>${Array.from({ length: 8 }, (_, k) => `<option value="${k + 1}"${c.home === k + 1 ? " selected" : ""}>${D.esc(D.houseName(k))}</option>`).join("")}</select></label>` : ""}
    <div class="mechk">
      ${chk("s", T("Salida: aquí empieza la gente", "Spawn: people start here"), c.s)}
      ${chk("l", T("Guarida de la bestia", "Beast lair"), c.l)}
      ${mode === "zombis" ? chk("c", T("Comunidad de supervivientes", "Survivor community"), c.c) : ""}
      ${mode === "mapa" ? chk("e", T("Aquí se cierra la tormenta al final", "The storm closes here at the end"), c.e) : ""}
      ${chk("d", T("Zona peligrosa: más accidentes", "Dangerous zone: more accidents"), c.d)}
    </div>
    ${legend()}`;
}
const chk = (f, label, on) => `<label class="mecb"><input type="checkbox" data-f="${f}"${on ? " checked" : ""}><span>${label}</span></label>`;
function legend() {
  return `<div class="meleg"><b>${T("Marcas", "Markers")}</b>
    <span>${D.icon("flag")}${T("Salida", "Spawn")}</span><span>${D.icon("star")}${T("Lugar especial", "Special place")}</span><span>${D.icon("paw")}${T("Guarida", "Lair")}</span>
    <span>${D.icon("target")}${T("Fin de tormenta", "Storm end")}</span><span>${D.icon("users")}${T("Comunidad", "Community")}</span><span>${D.icon("alert")}${T("Peligro", "Danger")}</span>
    <span>${D.icon("plus")}${T("Abundante", "Plenty")}</span><span>${D.icon("minus")}${T("Escaso", "Scarce")}</span></div>
    <label class="mecb"><input type="checkbox" data-f="beasts"${ed.beasts !== false ? " checked" : ""}><span>${T("Puede aparecer una bestia salvaje aunque no haya guarida", "A wild beast may appear even without a lair")}</span></label>`;
}

// ---------- eventos ----------
function onClick(e) {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "meClose") return closeEditor();
  if (b.dataset.tool) { tool = b.dataset.tool; D.tick(); render(); return; }
  if (b.dataset.brush) { brush = b.dataset.brush; D.tick(); renderSide(); return; }
  if (b.dataset.sz) { const [k, d] = [b.dataset.sz[0], b.dataset.sz[1] === "+" ? 1 : -1]; resize(ed.w + (k === "w" ? d : 0), ed.h + (k === "h" ? d : 0)); D.tick(); render(); return; }
  const act = b.dataset.act;
  if (act === "random") { randomize(true); D.tick(); render(); }
  else if (act === "clear") { ed.cells = ed.cells.map((c) => ({ b: c.b, ...(c.v ? { v: true } : {}) })); D.tick(); render(); }
  else if (act === "close") closeEditor();
  else if (act === "save") {
    if (stats().zones < 2) return msg(T("El mapa necesita al menos 2 zonas.", "The map needs at least 2 zones."), true);
    ed.name = (ed.name || "").trim() || T("Mapa sin nombre", "Untitled map");
    D.save(ed); closeEditor();
  } else if (act === "delete") { if (confirmDelete()) { D.remove(ed.id); closeEditor(); } }
  else if (act === "export") {
    const code = encode(ed), ta = document.getElementById("meCode"); ta.value = code; ta.select();
    (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => msg(T("Código copiado.", "Code copied.")), () => msg(T("Selecciona el código y cópialo.", "Select the code and copy it.")));
  } else if (act === "import") {
    const m = decode(document.getElementById("meCode").value);
    if (!m) return msg(T("Ese código no es válido.", "That code isn't valid."), true);
    ed = { ...m, id: ed.id }; sel = -1; render(); msg(T("Mapa cargado. Pulsa Guardar para quedártelo.", "Map loaded. Press Save to keep it."));
  }
}
let delArmed = 0;
function confirmDelete() { const now = Date.now(); if (now - delArmed < 3000) return true; delArmed = now; msg(T("Pulsa otra vez \"Borrar mapa\" para confirmar.", "Press \"Delete map\" again to confirm."), true); document.querySelector("#mapEd details.meshare").open = true; return false; }
function msg(t, bad) { const m = document.getElementById("meMsg"); if (!m) return; m.textContent = t; m.classList.toggle("bad", !!bad); document.querySelector("#mapEd details.meshare").open = true; }
function onInput(e) {
  const t = e.target;
  if (t.id === "meName") { ed.name = t.value; return; }
  const f = t.dataset.f; if (!f) return;
  if (f === "beasts") { ed.beasts = t.checked; return; }
  if (sel < 0) return;
  const c = ed.cells[sel];
  if (t.type === "checkbox") {
    // Fin de la tormenta y guarida: solo una por mapa.
    if (t.checked && (f === "e" || f === "l")) ed.cells.forEach((o) => delete o[f]);
    if (t.checked) c[f] = true; else delete c[f];
  } else if (f === "n") { if (t.value.trim()) c.n = t.value; else delete c.n; }
  else if (f === "r") { if (t.value) c.r = +t.value; else delete c.r; }
  else if (f === "home") { const h = +t.value; if (h) { ed.cells.forEach((o) => { if (o.home === h) delete o.home; }); c.home = h; } else delete c.home; }
  else if (f === "sp") { if (t.value) c.sp = t.value; else delete c.sp; }
  else if (f === "b") c.b = t.value;
  if (e.type === "change" || f === "n") drawGrid();
}

// ---------- código para compartir ----------
export function encode(m) {
  const data = { n: m.name, w: m.w, h: m.h, c: m.cells, bs: m.beasts === false ? 0 : 1 };
  return "MVS1:" + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}
export function decode(code) {
  try {
    const s = String(code || "").trim().replace(/^MVS1:/, "");
    const d = JSON.parse(decodeURIComponent(escape(atob(s))));
    const w = Math.max(MINS, Math.min(MAXW, d.w | 0)), h = Math.max(MINS, Math.min(MAXH, d.h | 0));
    if (!Array.isArray(d.c) || d.c.length !== w * h) return null;
    const ok = new Set(["b", "v", "n", "sp", "c", "s", "home", "e", "l", "r", "d"]);
    const cells = d.c.map((c) => Object.fromEntries(Object.entries(c || {}).filter(([k]) => ok.has(k)).map(([k, v]) => [k, k === "n" ? String(v).slice(0, 24) : v])));
    return { name: String(d.n || "").slice(0, 32), w, h, cells, beasts: d.bs !== 0 };
  } catch (e) { return null; }
}

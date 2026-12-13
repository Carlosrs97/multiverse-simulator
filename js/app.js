// Interfaz: editor de participantes, ajustes y reproductor de la partida.
import { simulate, shuffle, DEFAULT_CFG } from "./engine.js";
import { initAds, fillAd, adsOn, openPrivacyChoices } from "./ads.js";
import { MODES, REL, MEMORY_TEXT, MEMORY_LABEL, SURVIVAL_TEXT, FINALE, ARCS, ARC_TAGS, ARC_NAMES, ILLNESS, COMP, LIFE } from "./modes/index.js";
import { UI } from "./i18n.js";
import { sfx, setMuted, ambient } from "./audio.js";
import { initMapEditor, openEditor } from "./mapeditor.js";
import { TRAITS, TRAIT_IDS, randomTraits, ESCAPE_TEXT } from "./traits.js";

const SAMPLE = [["Lucía","f"],["Mateo","m"],["Valeria","f"],["Hugo","m"],["Martina","f"],["Leo","m"],["Sofía","f"],["Daniel","m"],["Paula","f"],["Álvaro","m"],["Carmen","f"],["Iker","m"],["Noa","f"],["Bruno","m"],["Irene","f"],["Marcos","m"],["Alba","f"],["Diego","m"],["Julia","f"],["Pablo","m"],["Lola","f"],["Adrián","m"],["Vega","x"],["Nico","m"]];
const sampleCast = () => SAMPLE.map(([name, gender]) => ({ name, gender, img: null, traits: [] }));
const ALLY_COLORS = ["#4fb0ff","#7ed46b","#c78bff","#ffd23f","#ff7ab6","#4ee0c8","#ff9f43","#a3b1ff"];
const GLOBAL_ICON = { winter: "sleepingbag", swarm: "users", herd: "users", fire: "torch", bomb: "explosives", heli: "base", radio: "scroll", night: "broken", blizzard: "sleepingbag", plague: "medkit", dragon: "grudge", bandits: "sword", harvest: "food", flood: "water", winterSurge: "globe", cold: "sleepingbag", meteor: "grudge", fog: "globe", heat: "globe", rain: "water", drop: "base", quake: "broken", beasts: "sword", surge: "globe" };
const HOUSE_STYLE = { war: ["#ff4b3a", "sword"], ally: ["#5fd38a", "link"], none: ["#9fc3ff", "scroll"] };
const STAT_STYLE = { army: ["#ff8a5c", "sword"], wealth: ["#ffd23f", "coin"], diplo: ["#9fc3ff", "scroll"] };
const REL_STYLE = { couple: ["#ff5fa2", "heart"], friend: ["#5fd38a", "users"], enemy: ["#ff4b3a", "grudge"], split: ["#c78bff", "heartbreak"], neutral: ["#98a2b6", "link"] };
const GENDERS = ["m", "f", "x"];
const MAX = 48;
// Concordancia de género para las fichas {A:o}, {A:their}…
const G = {
  es: { o: { m: "o", f: "a", x: "e" }, el: { m: "él", f: "ella", x: "elle" },
    // Por si algún texto en español usa una forma inglesa: se traduce a algo que encaja tras preposición.
    them: { m: "él", f: "ella", x: "elle" }, they: { m: "él", f: "ella", x: "elle" }, their: { m: "su", f: "su", x: "su" }, themselves: { m: "sí mismo", f: "sí misma", x: "sí misme" }, theirs: { m: "suyo", f: "suyo", x: "suyo" } },
  en: { theirs: { m: "his", f: "hers", x: "theirs" }, o: { m: "", f: "", x: "" }, el: { m: "him", f: "her", x: "them" }, their: { m: "his", f: "her", x: "their" }, them: { m: "him", f: "her", x: "them" }, they: { m: "he", f: "she", x: "they" }, themselves: { m: "himself", f: "herself", x: "themselves" } }
};

const $ = (id) => document.getElementById(id);
const T2 = (es, en) => (S.lang === "es" ? es : en);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (id) => `<svg class="ico"><use href="#i-${id}"/></svg>`;

/* ---------- estado guardado ---------- */
const KEY = "mvs2";
const S = Object.assign(
  { lang: "es", mode: "arena", sound: true, cast: sampleCast(), sizes: {}, houses: [], cfg: {} },
  (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })()
);
// El antiguo "Mapa abierto" ahora es la Arena con el mapa activado.
if (S.mode === "mapa") { S.mode = "arena"; S.cfg = { ...(S.cfg || {}), map: true }; }
if (!MODES[S.mode] || MODES[S.mode].hidden) S.mode = "arena";
S.cfg = { ...DEFAULT_CFG, ...S.cfg, links: (S.cfg && S.cfg.links) || [] };
// La letalidad por defecto pasó a ser baja: quien no la había cambiado a propósito, la recibe.
if (!S.cfgV) { S.cfgV = 2; if (S.cfg.lethal === "normal") S.cfg.lethal = "low"; }
S.cast.forEach((p) => { if (!GENDERS.includes(p.gender)) p.gender = "x"; if (!Array.isArray(p.traits)) p.traits = []; });
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin espacio: se sigue sin guardar */ } };
const tx = (k, ...a) => { const v = UI[S.lang][k]; return typeof v === "function" ? v(...a) : v; };
const M = () => MODES[S.mode];
const size = () => S.sizes[S.mode] || M().defSize;
setMuted(!S.sound);

/* ---------- avatares y textos ---------- */
// Aclara u oscurece un color (en vez de aplicar un filtro CSS, que es caro de pintar).
function shadeHex(hex, k) {
  const n = parseInt(hex.slice(1), 16), f = (c) => Math.round(Math.max(0, Math.min(255, k >= 0 ? c + (255 - c) * k : c * (1 + k))));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, "0")).join("");
}
const houseColor = (g) => `hsl(${(g * 47 + 20) % 360} 60% 55%)`;
const hue = (s) => { let h = 0; for (const c of s || "?") h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (s) => (s || "?").trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
function av(p, { dead = false, al = null } = {}) {
  const bg = p.img ? `background-image:url('${p.img}')` : `background-color:hsl(${hue(p.name)} 55% 38%)`;
  const ring = al != null ? ` ring" style="--al:${ALLY_COLORS[al % 8]};${bg}` : `" style="${bg}`;
  return `<span class="av${dead ? " dead" : ""}${ring}" title="${esc(p.name)}" aria-hidden="true">${p.img ? "" : esc(initials(p.name))}</span>`;
}
const sigil = (g) => `<span class="sigil" style="background:hsl(${(g * 47 + 20) % 360} 55% 38%)">${g + 1}</span>`;
const groupName = (g, houses = S.houses) => M().groupName(g, houses)[S.lang];
// Rellena {A}…{D}, {X}, {hA} y las fichas de género.
function fillText(str, who, house) {
  return esc(str).replace(/\{(h?)([A-DX])(?::(\w+))?\}/g, (m, h, l, form) => {
    const p = who[l]; if (!p) return "";
    if (form) return (G[S.lang][form] || {})[p.gender] ?? "";
    if (h) return `<span class="hs">${esc(house(p))}</span>`;
    return `<span class="nm">${esc(p.name)}</span>`;
  });
}
const plain = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");

const traitChips = (ids, cls = "") => ids.map((t) => TRAITS[t] ? `<span class="trc ${cls}" style="--tc:${TRAITS[t].c}" title="${esc(TRAITS[t].d[S.lang])}">${esc(TRAITS[t].n[S.lang])}</span>` : "").join("");

// Estado físico: un chip con el estado general y otros pequeños con la causa.
const HEALTH = [[1, "ok", "#5fd38a"], [2, "hurt", "#ffd23f"], [3.5, "bad", "#ff9f43"], [99, "crit", "#ff4b3a"]];
const MOOD = [[15, "despair", "#ff4b3a"], [35, "low", "#ff9f43"], [55, "down", "#ffd23f"], [80, null, null], [101, "high", "#5fd38a"]];
function moodHTML(p, m) {
  if (m == null || !game.cfg.mood) return "";
  const [, key, col] = MOOD.find(([max]) => m < max);
  return key ? `<span class="mood-chip" style="--hc:${col}" title="${esc(tx("moodLbl"))}: ${m}/100">${fillText(tx("mood")[key], { A: p }, () => "")}</span>` : "";
}
function healthHTML(p, t) {
  const [, , , , , , wounds, hunger, thirst, c] = t;
  const [, key, col] = HEALTH.find(([max]) => c < max);
  const lab = (k) => fillText(tx("health")[k], { A: p }, () => "");
  const bits = [];
  // Necesidades en palabras (no con iconos de objetos, para no confundirlas con lo que lleva encima).
  const nd = tx("needs");
  if (t[16]) { const pp = COMP.PETS[t[16][0]]; if (pp) bits.push(`<span class="need pet${pp.myth ? " myth" : ""}" style="--hc:${pp.c}" title="${esc(pp[S.lang])}">${icon("paw")}${esc(t[16][1])} · ${esc(pp[S.lang])}</span>`); }
  if (t[17]) { const [base0, plan] = t[17], sb = COMP.STRATS[base0], sp = COMP.STRATS[plan]; if (sb) bits.push(`<span class="need strat" style="--hc:${(sp || sb).c}" title="${esc((sp || sb).d[S.lang])}">${esc(sb[S.lang])}${sp && plan !== base0 ? " → " + esc(sp[S.lang]) : ""}</span>`); }
  if (t[14] && ILLNESS[t[14]]) bits.push(`<span class="need" style="--hc:#c58cff">${esc(ILLNESS[t[14]][S.lang])}</span>`);
  for (const a of t[15] || []) if (ARC_TAGS[a]) bits.push(`<span class="need" style="--hc:#ff9ec4">${esc(ARC_TAGS[a][S.lang])}</span>`);
  if (t[13]) bits.push(`<span class="need" style="--hc:#7fe0ff">${esc(nd.immune)}</span>`);
  if (t[11]) bits.push(`<span class="need bit" style="--hc:#b6ff5c">${esc(nd.bitten)}</span>`);
  if (wounds) bits.push(`<span class="need" style="--hc:#ff7a6b">${esc(nd.wounds(wounds))}</span>`);
  if (hunger >= 2) bits.push(`<span class="need" style="--hc:#9be07f">${esc(hunger >= 4 ? nd.starving : nd.hungry)}</span>`);
  if (thirst >= 2) bits.push(`<span class="need" style="--hc:#6fc2ff">${esc(thirst >= 3 ? nd.parched : nd.thirsty)}</span>`);
  if (key === "ok" && !bits.length) return "";
  return (key === "ok" ? "" : `<span class="hs-chip" style="--hc:${col}">${lab(key)}</span>`) + bits.join("");
}

/* ================= PORTADA ================= */
const ICONS = {
  arena: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#2a1410"/><path d="M32 9c6 10 15 14 15 27a15 15 0 0 1-30 0c0-8 5-11 7-17 2 5 4 7 7 8-1-7-2-11 1-18z" fill="#ff5a2c"/><path d="M32 30c3 5 7 7 7 12a7 7 0 0 1-14 0c0-4 3-6 4-9 1 2 2 3 3 3z" fill="#ffc247"/></svg>',
  mapa: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0d2826"/><path d="M14 20l12-5 12 5 12-5v29l-12 5-12-5-12 5z" fill="#1d4f48" stroke="#17c9b4" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 15v29M38 20v29" stroke="#17c9b4" stroke-width="2"/><circle cx="32" cy="32" r="14" fill="none" stroke="#c78bff" stroke-width="2.5" stroke-dasharray="4 3"/><circle cx="31" cy="30" r="3.5" fill="#ffd83d"/></svg>',
  zombis: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#16240f"/><path d="M20 50c0-10 4-16 12-16s12 6 12 16z" fill="#4f7a2e"/><circle cx="32" cy="25" r="11" fill="#7fbf4a"/><circle cx="28" cy="23" r="2.4" fill="#16240f"/><circle cx="37" cy="24" r="1.6" fill="#16240f"/><path d="M27 30l2 2 2-2 2 2 2-2" stroke="#16240f" stroke-width="1.8" fill="none"/><path d="M44 36l8-4M46 41l8-1" stroke="#7fbf4a" stroke-width="3" stroke-linecap="round"/></svg>',
  casas: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#2a0f16"/><path d="M14 42l-2-20 11 9 9-15 9 15 11-9-2 20z" fill="#d8344d"/><rect x="14" y="44" width="36" height="6" rx="2" fill="#e3c88f"/><circle cx="32" cy="16" r="3" fill="#e3c88f"/></svg>'
};
function renderModes() {
  $("modes").innerHTML = Object.values(MODES).filter((m) => !m.hidden).map((m) =>
    `<button type="button" class="mode" role="radio" aria-checked="${m.id === S.mode}" data-m="${m.id}" style="--c:${m.color}">${ICONS[m.id] || ""}<b>${m.name[S.lang]}${m.experimental ? ` <em class="exp">${esc(tx("experimental"))}</em>` : ""}</b><span>${m.desc[S.lang]}</span></button>`).join("");
}
// Mapas personalizados: elegir uno, crear uno nuevo o editar el elegido.
function mapList() { return Array.isArray(S.maps) ? S.maps : (S.maps = []); }
function selMap() { return mapList().find((m) => m.id === S.mapSel) || null; }
function renderMapBar() {
  const bar = $("mapBar"); if (!bar) return;
  if (!PMv().map) { bar.innerHTML = ""; return; }
  const cur = selMap();
  bar.innerHTML = `<span class="mbl">${icon("map")}${esc(T2("Mapa", "Map"))}</span>
    <select id="mapSel" aria-label="${esc(T2("Mapa de la partida", "Game map"))}"><option value="">${esc(T2("Generado al azar", "Randomly generated"))}</option>${mapList().map((m) => `<option value="${m.id}"${m.id === S.mapSel ? " selected" : ""}>${esc(m.name)} (${m.w}×${m.h})</option>`).join("")}</select>
    ${cur ? `<button type="button" class="btn" id="mapEdit">${icon("gear")}${esc(T2("Editar", "Edit"))}</button>` : ""}
    <button type="button" class="btn" id="mapNew">${icon("plus")}${esc(T2("Crear mapa", "Create map"))}</button>`;
}
const PMv = () => (M().mapVariant ? MODES[M().mapVariant] : M());
function renderSizes() {
  $("sizeLbl").textContent = M().sizeLabel[S.lang];
  $("sizes").innerHTML = M().sizes.map((n) => `<button type="button" data-size="${n}" aria-pressed="${n === size()}">${n}</button>`).join("");
}
function slotHTML(p, i) {
  const gl = tx("gender")[p.gender];
  return `<div class="slot">
    <button type="button" class="avbtn" data-photo="${i}" aria-label="${esc(tx("photo"))}">${av(p)}<span class="cam">${icon("cam")}</span></button>
    <div class="sf">
      <input data-name="${i}" value="${esc(p.name)}" placeholder="${esc(tx("namePh"))}" maxlength="24" aria-label="${esc(tx("namePh"))} ${i + 1}">
      ${S.cfg.traits ? `<button type="button" class="trbtn" data-traits="${i}" aria-label="${esc(tx("trTitle", p.name || "?"))}">${p.traits.length ? traitChips(p.traits) : `<span class="trc rnd">${esc(tx("trRandom"))}</span>`}</button>` : ""}
    </div>
    <button type="button" class="gbtn g-${p.gender}" data-gender="${i}" title="${esc(gl)}" aria-label="${esc(tx("genderLbl"))}: ${esc(gl)}">${icon("g" + p.gender)}</button>
    <button type="button" class="x" data-del="${i}" aria-label="${esc(tx("remove"))}">${icon("x")}</button>
  </div>`;
}
function renderGroups(focusIdx = null) {
  const n = size(), cast = S.cast, gCount = Math.max(1, Math.ceil(cast.length / n));
  const lastFull = cast.length > 0 && cast.length % n === 0;
  const add = cast.length < MAX ? `<button type="button" class="addslot" data-add>${icon("plus")}${esc(tx("addHere"))}</button>` : "";
  const total = lastFull && cast.length < MAX ? gCount + 1 : gCount;
  let html = "";
  for (let g = 0; g < total; g++) {
    const members = cast.slice(g * n, g * n + n);
    const head = S.mode === "casas"
      ? `${sigil(g)}<input data-house="${g}" value="${esc(S.houses[g] || groupName(g).replace(/^(Casa|House) /, ""))}" maxlength="18" aria-label="${esc(groupName(g))}">`
      : `${sigil(g)}<b>${esc(groupName(g))}</b>`;
    html += `<div class="group"><div class="ghead">${head}</div><div class="slots">${members.map((p, j) => slotHTML(p, g * n + j)).join("")}${g === total - 1 ? add : ""}</div></div>`;
  }
  $("groups").innerHTML = html;
  if (focusIdx != null) $("groups").querySelector(`[data-name="${focusIdx}"]`)?.focus();
  updateCount();
}
function named() { return S.cast.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), img: p.img, gender: p.gender, traits: p.traits || [] })); }
function problem() {
  const c = named();
  if (c.length > MAX) return tx("tooMany");
  if (c.length < 2) return tx("needMore");
  if ((M().minGroups || 1) > Math.ceil(c.length / size())) return tx("needGroups");
  return null;
}
function updateCount() {
  const pr = problem();
  $("count").textContent = pr || tx("count", named().length);
  $("count").classList.toggle("bad", !!pr);
  $("start").disabled = !!pr;
}
function addPerson(name = "", at = S.cast.length) {
  if (S.cast.length >= MAX) return;
  S.cast.splice(at, 0, { name, img: null, gender: "x", traits: [] }); save(); renderGroups(at);
}
let photoTarget = null;
async function loadPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const c = document.createElement("canvas"); c.width = c.height = 96;
    const s = Math.min(img.width, img.height);
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96);
    return c.toDataURL("image/jpeg", 0.82);
  } finally { URL.revokeObjectURL(url); }
}

/* ================= AJUSTES ================= */
const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-cfg="${key}" data-v="${v}" aria-pressed="${String(S.cfg[key]) === String(v)}">${esc(l)}</button>`).join("")}</div>`;
function renderCfg() {
  const c = tx("cfgOpt"), names = named().map((p) => p.name);
  const opt = (sel) => names.map((n) => `<option${n === sel ? " selected" : ""}>${esc(n)}</option>`).join("");
  const links = S.cfg.links.filter((l) => names.includes(l.a) && names.includes(l.b));
  $("cfgBody").innerHTML = `
    <div class="cfgrow"><div><b>${esc(tx("cfgMood"))}</b><small>${esc(tx("cfgMoodHint"))}</small></div>${seg("mood", [[true, c.on], [false, c.off]])}</div>
    <div class="cfgrow${S.cfg.mood ? "" : " off"}"><div><b>${esc(tx("cfgDespair"))}</b><small>${esc(tx("cfgDespairHint"))}</small></div>${seg("despair", [[true, c.on], [false, c.off]])}</div>
    <div class="cfgrow"><div><b>${esc(tx("cfgSurv"))}</b><small>${esc(tx("cfgSurvHint"))}</small></div>${seg("survival", [[true, c.on], [false, c.off]])}</div>
    <div class="cfgrow"><div><b>${esc(tx("cfgTraits"))}</b><small>${esc(tx("cfgTraitsHint"))}</small></div>${seg("traits", [[true, c.on], [false, c.off]])}</div>
    <div class="cfgrow"><div><b>${esc(tx("cfgRel"))}</b><small>${esc(tx("cfgRelHint"))}</small></div>${seg("rel", [[true, c.on], [false, c.off]])}</div>
    <div class="cfgrow${S.cfg.rel ? "" : " off"}"><div><b>${esc(tx("cfgMemory"))}</b><small>${esc(tx("cfgMemoryHint"))}</small></div>${seg("memory", [[true, c.on], [false, c.off]])}</div>
    <div class="cfgrow${S.cfg.rel ? "" : " off"}"><div><b>${esc(tx("cfgRomance"))}</b><small>${esc(tx("cfgRomanceHint"))}</small></div>${seg("romance", [["off", c.off], ["mixed", c.mixed], ["free", c.free]])}</div>
    <div class="cfgrow${S.cfg.rel ? "" : " off"}"><div><b>${esc(tx("cfgDrama"))}</b><small>${esc(tx("cfgDramaHint"))}</small></div>${seg("drama", [["low", c.low], ["mid", c.mid], ["high", c.high]])}</div>
    <div class="cfgrow"><div><b>${esc(tx("cfgLethal"))}</b><small>${esc(tx("cfgLethalHint"))}</small></div>${seg("lethal", [["low", c.low], ["normal", c.normal], ["high", c.high]])}</div>
    <div class="cfgrow"><div><b>${esc(T2("Narrador", "Narrator"))}</b><small>${esc(T2("Cómo cuenta la historia: épico, cruel, caótico o tranquilo.", "How the story is told: epic, cruel, chaotic or calm."))}</small></div>${seg("narrator", [["random", T2("Al azar", "Random")], ...Object.entries(LIFE.NARRATORS).map(([k, v]) => [k, v[S.lang]])])}</div>
    <div class="cfgrow"><div><b>${esc(T2("Modificadores", "Modifiers"))}</b><small>${esc(T2("Reglas especiales para esta partida. Puedes activar varias.", "Special rules for this game. You can turn on several."))}</small></div><div class="seg mods">${Object.entries(LIFE.MODS).map(([k, v]) => `<button type="button" data-mod="${k}" aria-pressed="${(S.cfg.mods || []).includes(k)}">${esc(v[S.lang])}</button>`).join("")}</div></div>
    <div class="cfgrow"><div><b>${esc(T2("Código de partida", "Game code"))}</b><small>${esc(T2("Con el mismo código, reparto y ajustes sale exactamente la misma partida. Vacío = al azar.", "Same code, cast and settings give exactly the same game. Empty = random."))}</small></div><input id="cfgSeed" class="seedin" inputmode="numeric" placeholder="${esc(T2("Al azar", "Random"))}" value="${S.cfg.seed || ""}"></div>
    <div class="cfgrow${S.cfg.rel ? "" : " off"}"><div><b>${esc(tx("cfgStart"))}</b><small>${esc(tx("cfgStartHint"))}</small></div>${seg("start", [["none", c.strangers], ["group", c.group], ["random", c.random]])}</div>
    <div class="cfglinks${S.cfg.rel ? "" : " off"}">
      <b>${esc(tx("cfgLinks"))}</b><small>${esc(tx("cfgLinksHint"))}</small>
      <ul>${links.length ? links.map((l) => {
        const [col, ic] = REL_STYLE[{ couple: "couple", friends: "friend", family: "friend", rivals: "enemy" }[l.type]];
        return `<li><span class="nm">${esc(l.a)}</span><span class="lt" style="color:${col}">${icon(ic)}${esc(tx("linkTypes")[l.type])}</span><span class="nm">${esc(l.b)}</span><button type="button" class="x" data-unlink="${S.cfg.links.indexOf(l)}" aria-label="${esc(tx("remove"))}">${icon("x")}</button></li>`;
      }).join("") : `<li class="none">${esc(tx("noLinks"))}</li>`}</ul>
      ${names.length >= 2 ? `<div class="linkform">
        <select id="lkA" aria-label="A">${opt(names[0])}</select>
        <select id="lkT" aria-label="${esc(tx("cfgLinks"))}">${Object.entries(tx("linkTypes")).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select>
        <select id="lkB" aria-label="B">${opt(names[1])}</select>
        <button type="button" class="btn" id="lkAdd">${icon("plus")}${esc(tx("addHere"))}</button>
      </div>` : ""}
    </div>`;
}
function openCfg() { renderCfg(); $("cfg").hidden = false; document.body.style.overflow = "hidden"; $("cfgClose").focus(); }
function closeCfg() { $("cfg").hidden = true; document.body.style.overflow = ""; $("cfgBtn").focus(); renderGroups(); }

/* ---------- partidas guardadas ---------- */
const PKEY = "mvs-presets";
const loadPresets = () => { try { return JSON.parse(localStorage.getItem(PKEY)) || []; } catch (e) { return []; } };
const storePresets = (l) => { try { localStorage.setItem(PKEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
// Lo que define una partida: universo, tamaños, participantes, casas y ajustes.
const snapshotSetup = (photos = true) => JSON.parse(JSON.stringify({
  v: 1, mode: S.mode, sizes: S.sizes, houses: S.houses, cfg: S.cfg,
  cast: S.cast.map((p) => ({ name: p.name, gender: p.gender, traits: p.traits || [], img: photos ? p.img : null }))
}));
function applySetup(d) {
  if (!d || !Array.isArray(d.cast)) throw new Error("bad");
  S.mode = d.mode === "mapa" ? "arena" : MODES[d.mode] && !MODES[d.mode].hidden ? d.mode : "arena";
  S.sizes = d.sizes && typeof d.sizes === "object" ? d.sizes : {};
  S.houses = Array.isArray(d.houses) ? d.houses.map((h) => String(h || "").slice(0, 18)) : [];
  S.cfg = { ...DEFAULT_CFG, ...(d.cfg || {}), links: Array.isArray(d.cfg?.links) ? d.cfg.links : [] };
  S.cast = d.cast.slice(0, MAX).map((p) => ({
    name: String(p.name || "").slice(0, 24), gender: GENDERS.includes(p.gender) ? p.gender : "x",
    traits: Array.isArray(p.traits) ? p.traits.filter((t) => TRAITS[t]).slice(0, 2) : [],
    img: typeof p.img === "string" && p.img.startsWith("data:image/") ? p.img : null
  }));
  document.body.dataset.mode = S.mode;
  save(); renderModes(); renderSizes(); renderGroups();
}
let delArm = null;
function renderPresets() {
  const list = loadPresets();
  $("prList").innerHTML = list.length ? `<ul class="prlist">${list.map((p, i) => {
    const m = MODES[p.data.mode] || MODES.arena, n = p.data.cast.filter((c) => c.name.trim()).length;
    const date = new Date(p.at).toLocaleDateString(S.lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "short" });
    return `<li style="--pc:${m.color}"><div class="avs">${p.data.cast.slice(0, 5).map((c) => av(c)).join("")}</div><div class="pi"><b>${esc(p.name)}</b><small>${esc(tx("prMeta", m.name[S.lang], n, date))}</small></div>
      <button type="button" class="btn" data-pload="${i}">${esc(tx("prLoad"))}</button>
      <button type="button" class="btn del${delArm === i ? " sure" : ""}" data-pdel="${i}">${esc(delArm === i ? tx("prSure") : tx("prDelete"))}</button></li>`;
  }).join("")}</ul>` : `<p class="none">${esc(tx("prEmpty"))}</p>`;
}
function openPresets() {
  delArm = null;
  $("prName").value = tx("prDefault", M().name[S.lang], named().length);
  $("prMsg").textContent = ""; $("prToast").textContent = "";
  renderPresets(); $("prSheet").hidden = false; document.body.style.overflow = "hidden"; $("prName").select();
}
function closePresets() { $("prSheet").hidden = true; document.body.style.overflow = ""; $("presetBtn").focus(); }

/* ---------- selector de rasgos ---------- */
let trTarget = null;
function renderTraitSheet() {
  const p = S.cast[trTarget];
  $("trTitle").textContent = tx("trTitle", p.name || "?");
  $("trBody").innerHTML = `<p class="trhint">${esc(tx("trHint"))}</p><div class="trgrid">${TRAIT_IDS.map((id) => {
    const t = TRAITS[id], on = p.traits.includes(id);
    return `<button type="button" class="trpick" data-trait="${id}" aria-pressed="${on}" style="--tc:${t.c}"><b>${esc(t.n[S.lang])}</b><small>${esc(t.d[S.lang])}</small></button>`;
  }).join("")}</div>`;
}
function openTraits(i) { trTarget = i; renderTraitSheet(); $("trSheet").hidden = false; document.body.style.overflow = "hidden"; $("trDone").focus(); }
function closeTraits() { $("trSheet").hidden = true; document.body.style.overflow = ""; const i = trTarget; trTarget = null; renderGroups(); $("groups").querySelector(`[data-traits="${i}"]`)?.focus(); }

function applyLang() {
  if (typeof renderMapBar === "function" && $("mapBar")) renderMapBar();
  document.documentElement.lang = S.lang;
  document.querySelectorAll("[data-i]").forEach((e) => { const v = UI[S.lang][e.dataset.i]; if (typeof v === "string") e.textContent = v; });
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === S.lang));
  $("pasteBox").placeholder = tx("pasteHint");
  for (const [id, k] of [["restart", "restart"], ["rosterBtn", "roster"], ["toEnd", "toEnd"], ["skip", "skip"], ["again", "again"]]) $(id).setAttribute("aria-label", tx(k));
  setSoundBtn();
  renderModes(); renderSizes(); renderGroups(); renderAbout();
  if (!$("cfg").hidden) renderCfg();
  if (!$("trSheet").hidden) renderTraitSheet();
  if (!$("prSheet").hidden) renderPresets();
  if (game) { buildMap(); rebuild(); }
}
// Texto de portada: qué es, cómo se juega y preguntas frecuentes (útil para la gente y para Google).
function renderAbout() {
  const A = tx("about");
  $("about").innerHTML = `<h2>${esc(A.title)}</h2>${A.intro.map((p) => `<p>${esc(p)}</p>`).join("")}
    <div class="about-grid">${A.modes.map(([t, d]) => `<div><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join("")}</div>
    <h2>${esc(A.howTitle)}</h2><ol>${A.how.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
    <h2>${esc(A.faqTitle)}</h2>${A.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}`;
}
function setSoundBtn() {
  $("snd").innerHTML = icon(S.sound ? "snd" : "mute");
  $("snd").setAttribute("aria-label", S.sound ? tx("muteOff") : tx("muteOn"));
  $("snd").title = $("snd").getAttribute("aria-label");
}

/* ================= PARTIDA ================= */
let game = null, idx = -1, timer = null, houses = [], tab = "people", openMem = null;
const isHead = (st) => st.type === "phase" || st.type === "recap" || st.type === "win";
const P = (id) => game.P[id];
const GM = () => MODES[game.mode];
// Solo se toca el DOM si el contenido ha cambiado (evita redibujar el panel y el mapa en cada paso).
const setHTML = (el, html) => { if (el._h === html) return false; el._h = html; el.innerHTML = html; return true; };
// Nombre del "cierre" del mapa según el universo (tormenta o Invierno).
const stormTx = (k, n) => { const o = game && GM().storm; if (!o) return tx({ lbl: "stormLbl", inStorm: "inStorm", brief: "briefStorm" }[k], n); const v = o[k]; return (typeof v === "function" ? v(n) : v)[S.lang]; };
const gName = (g) => GM().groupName(g, houses)[S.lang];
const who = (ids, x) => { const o = {}; ids.forEach((id, i) => { o["ABCD"[i]] = P(id); }); if (x != null) o.X = P(x); return o; };
const zoneName = (z) => (game && game.map && z != null ? game.map.zones[z].name[S.lang] : "");
const evText = (ev) => fillText(ev.t[S.lang].replace(/\{(?:Z|z[A-D])\}/g, "\u0001"), who(ev.ids, ev.x), (p) => gName(p.g)).replace(/\u0001/g, `<span class="zn">${esc(zoneName(ev.z))}</span>`);

function itemTag(key, label) {
  const it = GM().items?.[key]; if (!it) return "";
  return `<span class="tag" style="color:${it.c}">${icon(key)}<span>${esc(label)} ${esc(it[S.lang].toLowerCase())}</span></span>`;
}
function relTag([a, b, type]) {
  const [col, ic] = REL_STYLE[type];
  return `<span class="tag" style="color:${col}">${icon(ic)}<span>${esc(tx("relTag")[type])}: ${esc(P(a).name)} · ${esc(P(b).name)}</span></span>`;
}
function evHTML(st, fresh) {
  const ev = st.ev, al = ev.al;
  const cls = ["ev", fresh ? "new" : "", ev.k.length ? "death" : "", ev.kind || "", al != null ? "ally" : "",
    ev.rel.some((r) => r[2] === "couple") ? "love" : ""].join(" ");
  const style = al != null ? ` style="--al:${ALLY_COLORS[al % 8]}"` : "";
  const avs = (ev.kind === "global" ? `<span class="gico">${icon(GLOBAL_ICON[ev.gid] || "globe")}</span>` : "") + ev.ids.map((id) => av(P(id), { dead: ev.k.includes(id) })).join("") + (ev.x != null ? `<span class="ghost">${av(P(ev.x), { dead: true })}</span>` : "");
  const link = al != null ? `<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M12 30 Q50 -6 88 30"/></svg>` : "";
  const hearts = cls.includes("love") ? `<span class="hearts">${icon("heart")}${icon("heart")}${icon("heart")}</span>` : "";
  const names = (ids) => ids.map((id) => P(id).name).join(", ");
  const out = ev.out ? [
    ev.out.k.length ? `<span class="tag out-k">${icon("x")}<span>${esc(tx("outDie", names(ev.out.k)))}</span></span>` : "",
    ev.out.hurt.length ? `<span class="tag out-h">${icon("medkit")}<span>${esc(tx("outHurt", names(ev.out.hurt)))}</span></span>` : "",
    ev.out.safe.length ? `<span class="tag out-s">${icon("base")}<span>${esc(tx("outSafe", names(ev.out.safe)))}</span></span>` : "",
    !ev.out.k.length && !ev.out.hurt.length && ev.ids.length && !["drop", "rain", "harvest", "heat", "surge", "winterSurge"].includes(ev.gid) ? `<span class="tag out-s">${icon("star")}<span>${esc(tx("outNone"))}</span></span>` : ""
  ] : [];
  const ztags = [
    ev.kind === "desperate" ? `<span class="tag desp-tag">${icon("water")}<span>${esc(tx("despTag"))}</span></span>` : "",
    ev.land ? `<span class="tag" style="color:${ev.land[1] >= 0 ? houseColor(ev.land[1]) : "var(--mute)"}">${icon("base")}<span>${esc(ev.land[1] >= 0 ? tx("landTag", zoneName(ev.land[0]), gName(ev.land[1])) : tx("landLost", zoneName(ev.land[0])))}</span></span>` : "",
    ev.wk ? `<span class="tag z-tag">${icon("sword")}<span>${esc(tx("wkTag", ev.wk))}</span></span>` : "",
    ev.kind === "bite" || (ev.bite && ev.bite.length) ? `<span class="tag z-bite">${icon("broken")}<span>${esc(tx("biteTag"))}</span></span>` : "",
    ev.kind === "rise" ? `<span class="tag z-tag">${icon("broken")}<span>${esc(tx("riseTag"))}</span></span>` : ""
  ];
  const battle = ev.battle ? (() => {
    const b = ev.battle, side = (g, [a0, a1], cls) => `<div class="bside ${cls}${b.win === g ? " won" : ""}" style="--hc:${houseColor(g)}"><b>${b.win === g ? icon("star") : ""}${esc(gName(g))}</b><span class="bbar"><i style="width:${a0}%"></i><i class="now" style="width:${a1}%;--from:${a0}%"></i></span><small>${a0 === a1 ? esc(tx("armyN", a0)) : `${a0} → ${a1}`}</small></div>`;
    return `<div class="battle ${b.stage}${b.rout ? " rout" : ""}"><div class="bhead">${icon("sword")}<span>${esc(tx("battleOf", zoneName(b.z)))}</span>${b.stage === "end" && b.rout ? `<em>${esc(tx("routTag"))}</em>` : ""}${b.castle ? `<em>${esc(tx("castleFalls"))}</em>` : ""}</div><div class="bsides">${side(b.a, b.armyA, "l")}<span class="vs">VS</span>${side(b.b, b.armyB, "r")}</div></div>`;
  })() : "";
  const tags = [...out, ...ztags,
    ...invGroups(ev.got).map(([k, n]) => itemTag(k, tx("gets") + (n > 1 ? ` ${n}×` : ""))),
    ev.wx && LIFE.WEATHER[ev.wx] ? `<span class="tag" style="color:${LIFE.WEATHER[ev.wx].c}">${icon("cloud")}<span>${esc(LIFE.WEATHER[ev.wx][S.lang])}</span></span>` : "",
    ev.earned && TRAITS[ev.earned[1]] ? `<span class="tag" style="color:${TRAITS[ev.earned[1]].c}">${icon("star")}<span>${esc(P(ev.earned[0]).name)} · ${esc(TRAITS[ev.earned[1]].n[S.lang])}</span></span>` : "",
    ev.nick && ev.nick[1] ? `<span class="tag nick-tag">${icon("star")}<span>«${esc(ev.nick[1][S.lang])}»</span></span>` : "",
    ev.inherit != null ? `<span class="tag" style="color:#c9a46a">${icon("save")}<span>${esc(T2("Hereda sus cosas: ", "Inherits their things: ") + P(ev.inherit).name)}</span></span>` : "",
    ev.wInherit ? `<span class="tag nick-tag">${icon("sword")}<span>${esc(P(ev.wInherit[0]).name)} · «${esc(ev.wInherit[1])}»</span></span>` : "",
    ev.tribe && ev.tribe[1] ? `<span class="tag" style="color:${ALLY_COLORS[ev.tribe[0] % 8]}">${icon("link")}<span>${esc(T2("Tribu: ", "Tribe: ") + ev.tribe[1][S.lang])}</span></span>` : "",
    ev.debtBetray != null ? `<span class="tag" style="color:#c78bff">${icon("broken")}<span>${esc(T2("Mata a quien le salvó", "Kills the one who saved them"))}</span></span>` : "",
    ev.kind === "myth" ? `<span class="tag myth-tag">${icon("star")}<span>${esc(tx("mythTag"))}</span></span>` : "",
    ev.kind === "tame" && ev.petAct ? `<span class="tag pet-tag">${icon("paw")}<span>${esc(tx("tameTag", P(ev.petAct[0]).name, COMP.PETS[ev.petAct[1]][S.lang]))}</span></span>` : "",
    ev.petLost ? `<span class="tag" style="color:#c78bff">${icon("paw")}<span>${esc(tx("petLostTag", ev.petLost[2]))}</span></span>` : "",
    ev.pet ? `<span class="tag pet-tag">${icon("paw")}<span>${esc(tx("adoptTag", P(ev.pet[0]).name, ev.pet[2]))}</span></span>` : "",
    ev.plan && COMP.STRATS[ev.plan[1]] ? `<span class="tag plan-tag" style="color:${COMP.STRATS[ev.plan[1]].c}">${icon("scroll")}<span>${esc(tx("planTag", COMP.STRATS[ev.plan[1]][S.lang]))}</span></span>` : "",
    ev.saver != null ? `<span class="tag" style="color:#5fd38a">${icon("shield")}<span>${esc(tx("savedTag", P(ev.saver).name))}</span></span>` : "",
    ev.kind === "rare" ? `<span class="tag comic-tag rare-tag">${icon("star")}<span>${esc(tx("rareTag"))}</span></span>` : "",
    ev.kind === "comic" ? `<span class="tag comic-tag">${icon("star")}<span>${esc(tx("comicTag"))}</span></span>` : "",
    ev.kind === "stupid" ? `<span class="tag comic-tag">${icon("star")}<span>${esc(tx("stupidTag"))}</span></span>` : "",
    ...ev.loot.map((k) => itemTag(k, tx("loots"))),
    ...ev.stolen.map((k) => itemTag(k, tx("steals"))),
    ...(ev.used || []).map((k) => itemTag(k, tx("uses"))),
    al != null ? `<span class="tag" style="color:${ALLY_COLORS[al % 8]}">${icon("link")}<span>${esc(tx("joins"))}</span></span>` : "",
    ev.broke ? `<span class="tag" style="color:var(--acc)">${icon("broken")}<span>${esc(tx("breaks"))}</span></span>` : "",
    ev.kind === "revenge" ? `<span class="tag" style="color:#ff4b3a">${icon("grudge")}<span>${esc(tx("revengeTag"))}</span></span>` : "",
    ev.kind === "duel" || ev.kind === "finale" ? `<span class="tag duel-tag">${icon("sword")}<span>${esc(FINALE.tag[S.lang])}</span></span>` : "",
    ...ev.rel.filter((r) => r[2] !== "neutral").map(relTag),
    ...(ev.house || []).map(([st, a, b]) => { const [col, ic] = HOUSE_STYLE[st]; return `<span class="tag" style="color:${col}">${icon(ic)}<span>${esc(tx(game.houses ? "hsTag" : "hsTagT")[st])}: ${esc(gName(a))} · ${esc(gName(b))}</span></span>`; }),
    ...(ev.stat || []).map(([g, k, d]) => `<span class="tag stat" style="color:${STAT_STYLE[k][0]}">${icon(STAT_STYLE[k][1])}<span>${esc(gName(g))} ${d > 0 ? "+" : ""}${d} ${esc(tx("stats")[k].toLowerCase())}</span></span>`),
    ev.base ? `<span class="tag" style="color:${ev.base[0] === "up" ? "#5fd38a" : "#ff4b3a"}">${icon("base")}<span>${esc(tx(ev.base[0] === "up" ? "baseUp" : "baseDown"))}</span></span>` : "",
    ev.trait ? `<span class="tag" style="color:${TRAITS[ev.trait[1]].c}">${icon("star")}<span>${esc(TRAITS[ev.trait[1]].n[S.lang])}: ${esc(P(ev.trait[0]).name)}</span></span>` : "",
    ...(ev.mood || []).map(([id, d]) => `<span class="tag" style="color:${d > 0 ? "#5fd38a" : "#c78bff"}">${icon(d > 0 ? "heart" : "heartbreak")}<span>${esc(P(id).name)} · ${esc(tx("moodLbl").toLowerCase())} ${d > 0 ? "+" : ""}${d}</span></span>`),
    ...[...new Map((ev.lv || []).map(([id, lv]) => [id, lv]))].map(([id, lv]) => `<span class="tag lvup" style="color:#ffd23f">${icon("star")}<span>${esc(P(id).name)} · ${esc(tx("lvTag", lv))}</span></span>`)
  ].join("");
  return `<div class="${cls}"${style}><div class="avs">${avs}${link}</div><div><p>${evText(ev)}</p>${ev.last ? `<p class="lastw">— ${esc(ev.last[1][S.lang])}</p>` : ""}${battle}${tags ? `<div class="tags">${tags}</div>` : ""}</div>${hearts}</div>`;
}
function fallenHTML(st, fresh) {
  const p = P(st.id);
  return `<div class="fl${fresh ? " new" : ""}">${av(p, { dead: true })}<span class="nm">${esc(p.name)}</span><small>${esc(gName(p.g))}</small></div>`;
}
function winHTML(st) {
  const w = P(st.w), m = GM(), cs = getComputedStyle(document.body);
  const colors = [cs.getPropertyValue("--acc"), cs.getPropertyValue("--acc2"), "#fff", ...ALLY_COLORS.slice(0, 3)];
  const conf = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2, d = 140 + Math.random() * 260;
    return `<i class="conf" style="background:${colors[i % colors.length]};--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d * 0.7 + 120}px;--r:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 0.25}s"></i>`;
  }).join("");
  const rows = game.rank.map((p, i) => {
    const [alive, kills] = st.s.p[p.id];
    return `<tr><td class="n">${i + 1}</td><td><span class="who">${av(p, { dead: !alive })}${esc(p.name)}</span></td><td class="res">${alive ? esc(tx("survives")) : esc(tx("fell", p.fell[S.lang]))}</td><td class="n">${kills}</td></tr>`;
  }).join("");
  const f = (s) => fillText(s, { A: w }, (p) => gName(p.g));
  const team = game.teams && !game.houses && m.winTeam;
  return `<div class="win">${conf}${av(w)}<h3>${f((team ? m.winTeam : m.win)[S.lang])}</h3><p>${f((team ? m.winTeamSub : m.winSub)[S.lang])}</p>${w.traits.length ? `<div class="wtr">${traitChips(w.traits)}</div>` : ""}</div>
    <table class="rank"><thead><tr><th class="n">${tx("place")}</th><th>${tx("name")}</th><th>${tx("result")}</th><th class="n">${tx("kills")}</th></tr></thead><tbody>${rows}</tbody></table>${finalExtras(st)}${podiums(st)}`;
}

// Crónica: un resumen narrado de la partida, a partir de lo que ha pasado.
function chronicle(st) {
  const evs = game.steps.filter((x) => x.type === "ev").map((x) => x.ev), nm = (id) => P(id).name, out = [];
  const w = P(st.w), wt = st.s.p[w.id];
  if (game.world && LIFE.WORLD[game.world]) out.push(T2(`Fue ${LIFE.WORLD[game.world].es.toLowerCase()}, contado por un narrador ${LIFE.NARRATORS[game.narr].es.toLowerCase()}.`, `It was a ${LIFE.WORLD[game.world].en.toLowerCase()}, told by a ${LIFE.NARRATORS[game.narr].en.toLowerCase()} narrator.`));
  const first = evs.find((e) => e.k.length);
  if (first) out.push(T2(`${nm(first.k[0])} fue el primero en caer.`, `${nm(first.k[0])} was the first to fall.`));
  const killer = game.P.slice().sort((a, b) => st.s.p[b.id][1] - st.s.p[a.id][1])[0];
  if (killer && st.s.p[killer.id][1] >= 2) out.push(T2(`${killer.name} fue la mano más letal, con ${st.s.p[killer.id][1]} bajas.`, `${killer.name} was the deadliest hand, with ${st.s.p[killer.id][1]} kills.`));
  const love = evs.find((e) => (e.rel || []).some((r) => r[2] === "couple"));
  if (love) { const r = love.rel.find((x) => x[2] === "couple"); out.push(T2(`${nm(r[0])} y ${nm(r[1])} se enamoraron en mitad del caos.`, `${nm(r[0])} and ${nm(r[1])} fell in love amid the chaos.`)); }
  const bet = evs.find((e) => e.kind === "betray" && e.k.length);
  if (bet) out.push(T2(`Nadie olvidará la traición de ${nm(bet.ids[0])} a ${nm(bet.k[0])}.`, `No one will forget ${nm(bet.ids[0])}'s betrayal of ${nm(bet.k[0])}.`));
  const sav = evs.find((e) => e.saver != null);
  if (sav) out.push(T2(`${nm(sav.saver)} se jugó la vida por ${nm(sav.ids[1])}.`, `${nm(sav.saver)} risked everything for ${nm(sav.ids[1])}.`));
  const myth = evs.find((e) => e.tamed && COMP.PETS[e.petAct[1]] && COMP.PETS[e.petAct[1]].myth);
  if (myth) out.push(T2(`${nm(myth.petAct[0])} domó a un ${COMP.PETS[myth.petAct[1]].es.toLowerCase()}, algo que nadie había visto.`, `${nm(myth.petAct[0])} tamed a ${COMP.PETS[myth.petAct[1]].en.toLowerCase()}, something no one had ever seen.`));
  const slay = evs.find((e) => e.beastSlain != null);
  if (slay) out.push(T2(`${nm(slay.beastSlain)} cazó a la bestia que aterrorizaba el mapa.`, `${nm(slay.beastSlain)} slew the beast that terrorised the map.`));
  const nicks = game.P.filter((p) => st.s.p[p.id][18]).slice(0, 2);
  if (nicks.length) out.push(T2(`Hubo quien se ganó un apodo: ${nicks.map((p) => `${p.name}, «${st.s.p[p.id][18].es}»`).join(" y ")}.`, `Some earned a nickname: ${nicks.map((p) => `${p.name}, "${st.s.p[p.id][18].en}"`).join(" and ")}.`));
  const g = wt[19], G0 = g && LIFE.GOALS[g[0]];
  const done = goalDone(st, w);
  out.push(T2(`Al final ganó ${w.name}${G0 ? `, que quería ${lc(G0.es.replace("$X", g[1]))}, y ${done ? "lo consiguió" : "no lo consiguió"}` : ""}.`, `In the end ${w.name} won${G0 ? `, who wanted to ${lc(G0.en.replace("$X", g[1]))}, and ${done ? "did it" : "didn't"}` : ""}.`));
  return out.join(" ");
}
function lc(t) { return t.charAt(0).toLowerCase() + t.slice(1); }
function goalDone(st, w) {
  const g = st.s.p[w.id][19]; if (!g) return false;
  if (g[2]) return true;
  if (g[0] === "home" || g[0] === "survive") return true;
  if (g[0] === "protect") { const q = game.P.find((p) => p.name === g[1]); return !!(q && st.s.p[q.id][0]); }
  return false;
}
// Logros: se guardan entre partidas.
const AKEY = "mvs-ach";
function achievements(st) {
  const w = P(st.w), t = st.s.p[w.id], evs = game.steps.filter((x) => x.type === "ev").map((x) => x.ev);
  const first = game.steps[0].s.p[w.id];
  const pet = t[16] && COMP.PETS[t[16][0]];
  const got = {
    pacifist: t[1] === 0, pet: !!t[16], myth: !!(pet && pet.myth),
    couple: t[4] != null && st.s.p[t[4]] && st.s.p[t[4]][0],
    massacre: game.P.some((p) => st.s.p[p.id][1] >= 5), nick: !!t[18], underdog: first[5] <= 2,
    beast: evs.some((e) => e.beastSlain != null), legend: t[3].some((i) => COMP.SPECIAL_IDS.includes(i)),
    bet: !!game.bet && game.bet === w.name, goal: goalDone(st, w), traitor: evs.some((e) => e.kind === "betray" && e.ids[0] === w.id)
  };
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(AKEY) || "{}"); } catch (e) { saved = {}; }
  const fresh = Object.keys(got).filter((k) => got[k] && !saved[k]);
  if (!game.achSaved) { for (const k of fresh) saved[k] = Date.now(); try { localStorage.setItem(AKEY, JSON.stringify(saved)); } catch (e) { /* sin almacenamiento */ } game.achSaved = fresh; }
  const now = game.achSaved, all = Object.keys(LIFE.ACHIEVEMENTS);
  return `<section class="achv"><h4>${icon("trophy")}<span>${esc(T2("Logros", "Achievements"))} · ${all.filter((k) => saved[k]).length}/${all.length}</span></h4><ul>${all.map((k) => `<li class="${saved[k] ? "on" : ""}${now.includes(k) ? " new" : ""}">${icon(saved[k] ? "star" : "x")}<span>${esc(LIFE.ACHIEVEMENTS[k][S.lang])}</span>${now.includes(k) ? `<em>${esc(T2("¡Nuevo!", "New!"))}</em>` : ""}</li>`).join("")}</ul></section>`;
}
function finalExtras(st) {
  const w = P(st.w);
  const bet = game.bet ? `<p class="betres ${game.bet === w.name ? "ok" : "ko"}">${esc(T2("Tu apuesta", "Your bet"))}: <b>${esc(game.bet)}</b> — ${esc(game.bet === w.name ? T2("¡acertaste!", "you called it!") : T2("esta vez no", "not this time"))}</p>` : "";
  return `<section class="chron"><h4>${icon("scroll")}<span>${esc(T2("Crónica de la partida", "Chronicle of the game"))}</span></h4><p>${esc(chronicle(st))}</p><p class="seedl">${esc(T2("Código de partida", "Game code"))}: <b>${game.seed}</b> · <small>${esc(T2("Con el mismo reparto y ajustes, este código repite la partida.", "With the same cast and settings, this code replays the game."))}</small></p>${bet}</section>${achievements(st)}`;
}
// Podios: quién ha destacado en qué, contado a partir de lo que ha pasado en la historia.
const PODS = [
  ["kills", "sword", "#ff6b5b", "Más bajas", "Most kills"],
  ["friends", "users", "#5fd38a", "Más amigos", "Most friends"],
  ["love", "heart", "#ff5fa2", "Más romances", "Most romances"],
  ["allies", "link", "#6fc2ff", "Más alianzas", "Most alliances"],
  ["saver", "shield", "#9fd8cb", "Ángel de la guarda", "Guardian angel"],
  ["escapes", "star", "#ffd23f", "Se libró de la muerte", "Cheated death"],
  ["finder", "binoculars", "#c98b4a", "Mejor buscador", "Best scavenger"],
  ["generous", "food", "#7ed46b", "Más generoso", "Most generous"],
  ["tamer", "paw", "#d9a066", "Amigo de los animales", "Animal friend"],
  ["levels", "trophy", "#e8b84a", "Más ha crecido", "Grew the most"],
  ["traitor", "broken", "#c78bff", "Más traicionero", "Most treacherous"],
  ["comic", "star", "#ffd83d", "Payaso de la partida", "Class clown"],
  ["travel", "globe", "#17c9b4", "Trotamundos", "Globetrotter"]
];
function podiums(st) {
  const n = game.P.length, c = Object.fromEntries(PODS.map(([k]) => [k, new Array(n).fill(0)]));
  const first = game.steps[0].s;
  for (let i = 0; i < n; i++) { c.kills[i] = st.s.p[i][1]; c.levels[i] = st.s.p[i][5] - first.p[i][5]; }
  for (const step of game.steps) {
    if (step.type !== "ev") continue;
    const ev = step.ev, a = ev.ids[0];
    for (const [x, y, k] of ev.rel || []) { if (k === "friend") { c.friends[x]++; c.friends[y]++; } if (k === "couple") { c.love[x]++; c.love[y]++; } }
    if (ev.al != null) for (const id of ev.ids) c.allies[id]++;
    if (ev.saver != null) c.saver[ev.saver]++;
    if (ev.kind === "escape" && ev.ids.length) c.escapes[ev.ids.length === 1 ? a : ev.ids[1]]++;
    if (ev.revive) c.escapes[a]++;
    if (a != null) c.finder[a] += (ev.got || []).length + (ev.loot || []).length + (ev.stolen || []).length;
    if (ev.kind === "relief" && ev.ids.length === 2 && (ev.used || []).length) c.generous[a]++;
    if (ev.tamed) c.tamer[ev.petAct[0]]++;
    if (ev.pet) c.tamer[ev.pet[0]]++;
    if (ev.kind === "betray" && a != null) c.traitor[a]++;
    if ((ev.kind === "comic" || ev.kind === "stupid") && a != null) c.comic[a]++;
    if (ev.kind === "travel") for (const id of ev.ids) c.travel[id]++;
  }
  const medal = ["#ffd23f", "#c9ced8", "#d08a4a"];
  const cards = PODS.map(([k, ic, col, es, en]) => {
    const top = c[k].map((v, i) => [i, v]).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]).slice(0, 3);
    if (!top.length) return "";
    return `<div class="pod" style="--pc:${col}"><b>${icon(ic)}<span>${esc(S.lang === "es" ? es : en)}</span></b><ol>${top.map(([i, v], r) => `<li style="--mc:${medal[r]}"><em>${r + 1}</em>${av(P(i), { dead: !st.s.p[i][0] })}<span class="pn">${esc(P(i).name)}</span><span class="pv">${v}</span></li>`).join("")}</ol></div>`;
  }).filter(Boolean);
  if (!cards.length) return "";
  return `<section class="pods"><h4>${icon("trophy")}<span>${esc(tx("podTitle"))}</span></h4><p>${esc(tx("podSub"))}</p><div class="podgrid">${cards.join("")}</div></section>`;
}
const itemHTML = (st, fresh) => (st.type === "ev" ? evHTML(st, fresh) : st.type === "fallen" ? fallenHTML(st, fresh) : "");

// Narrador: dos o tres frases sobre cómo está la historia al empezar cada fase.
const nm = (p) => `<span class="nm">${esc(p.name)}</span>`;
const list = (ps) => ps.length === 1 ? nm(ps[0]) : ps.slice(0, -1).map(nm).join(", ") + ` ${tx("and")} ` + nm(ps[ps.length - 1]);
function briefHTML(st) {
  if (st.type !== "phase") return "";
  const s = st.s, alive = game.P.filter((p) => s.p[p.id][0]);
  const out = [];
  if (idx === 0) out.push(tx(game.teams && !game.houses ? "briefStartT" : "briefStart", alive.length));
  const top = alive.slice().sort((a, b) => s.p[b.id][1] - s.p[a.id][1])[0];
  if (top && s.p[top.id][1] >= 2) out.push(tx("briefTop", nm(top), s.p[top.id][1]));
  if (game.houses) {
    const hs = [...new Set(alive.map((p) => p.g))];
    const strong = hs.slice().sort((a, b) => s.h[b][0] - s.h[a][0])[0];
    if (strong != null) out.push(tx("briefStrong", `<span class="hs">${esc(gName(strong))}</span>`));
    const wars = s.hs.filter((h) => h[2] === "war").length;
    if (wars) out.push(tx("briefWars", wars));
  } else if (game.teams) {
    const wars = s.hs.filter((h) => h[2] === "war").length, pacts = s.hs.filter((h) => h[2] === "ally").length;
    if (wars) out.push(tx("briefWarsT", wars));
    if (pacts) out.push(tx("briefPactsT", pacts));
  }
  const al = new Map();
  alive.forEach((p) => { const a = s.p[p.id][2]; if (a != null) { if (!al.has(a)) al.set(a, []); al.get(a).push(p); } });
  const big = [...al.values()].sort((a, b) => b.length - a.length)[0];
  if (big && big.length >= 2) out.push(tx("briefAlliance", list(big)));
  const cp = s.r.filter((r) => r[2] === "couple");
  if (cp.length) out.push(tx("briefCouple", nm(P(cp[0][0])), nm(P(cp[0][1])), cp.length - 1));
  const en = s.r.filter((r) => r[2] === "enemy").sort((a, b) => a[3] - b[3])[0];
  if (en) out.push(tx("briefGrudge", nm(P(en[0])), nm(P(en[1]))));
  if (game.map) {
    if (s.m.st && idx > 0) { const [cx, cy, r] = s.m.st, safe = game.map.zones.filter((z) => Math.hypot(z.x * 100 + 50 - cx, z.y * 100 + 50 - cy) <= r).length; out.push(stormTx("brief", safe)); }
    const bs = s.m.b.filter((b) => b[3]).length;
    if (bs) out.push(tx("briefBases", bs));
  }
  if (game.cfg.mood) {
    const sad = alive.filter((p) => s.p[p.id][10] < 30).sort((a, b) => s.p[a.id][10] - s.p[b.id][10]);
    if (sad.length) out.push(tx("briefSad", list(sad.slice(0, 2))));
  }
  const crit = alive.filter((p) => s.p[p.id][9] >= 3.5);
  if (crit.length) out.push(tx("briefCrit", list(crit.slice(0, 3))));
  const wd = alive.filter((p) => s.p[p.id][6] && s.p[p.id][9] < 3.5);
  if (wd.length) out.push(tx("briefWounded", list(wd.slice(0, 3)), wd.length));
  if (out.length > 3) { const keep = out.slice(0, idx === 0 ? 1 : 0); const rest = out.slice(keep.length); const k = idx % rest.length; out.splice(0, out.length, ...keep, ...rest.slice(k), ...rest.slice(0, k)); }
  const world = idx === 0 && game.world && LIFE.WORLD[game.world] ? `<b class="wld">${esc(LIFE.WORLD[game.world][S.lang])}</b>: ${esc(LIFE.WORLD[game.world].d[S.lang])} ${esc(T2("Narrador", "Narrator"))}: <b>${esc(LIFE.NARRATORS[game.narr][S.lang])}</b>. ` : "";
  return world + out.slice(0, world ? 2 : 3).join(" ");
}
function lifeLine(p, t) {
  const g = t[19], G0 = g && LIFE.GOALS[g[0]];
  const goal = G0 ? `${esc(T2("Objetivo", "Goal"))}: ${esc(G0[S.lang].replace("$X", g[1]))}${g[2] ? " ✓" : ""}` : "";
  return [goal, `${esc(T2("Le gusta", "Likes"))} ${esc(LIFE.LIKES[p.like][S.lang])} · ${esc(T2("teme", "fears"))} ${esc(LIFE.FEARS[p.fear][S.lang])}`, esc(LIFE.QUIRKS[p.quirk][S.lang])].filter(Boolean).join("<br>");
}
function renderHead(st) {
  $("pMode").textContent = GM().name[S.lang];
  $("pTitle").textContent = st.type === "win" ? tx("resultTitle") : st.t[S.lang];
  $("pTitle").style.animation = "none"; void $("pTitle").offsetWidth; $("pTitle").style.animation = "";
  let wk = null; for (let h = Math.max(0, idx); h >= 0 && !wk; h--) wk = game.steps[h].w;
  const wx = st.type !== "win" && wk && LIFE.WEATHER[wk];
  if (wx) $("pMode").innerHTML = `${esc(GM().name[S.lang])}<span class="wx" style="--wc:${wx.c}">${esc(wx[S.lang])}</span>`;
  $("pLeft").innerHTML = st.type === "win" ? "" : tx("left", st.left);
  const b = briefHTML(st);
  $("pBrief").innerHTML = b; $("pBrief").hidden = !b;
}
function headBody(st) {
  if (st.type === "win") return winHTML(st) + (adsOn() ? `<div class="adslot" data-slot="result" hidden></div>` : "");
  if (st.type === "recap") return st.ids.length ? `<div class="recap" id="recapGrid"></div>` : `<p class="none">${esc(tx("none"))}</p>`;
  return `<p class="hint">${esc(tx("tapHint"))}</p>`;
}
function fillResultAd() { const el = $("feed").querySelector('.adslot[data-slot="result"]'); if (el) fillAd(el, tx("adLabel")); }
function appendItem(st, fresh) {
  $("feed").querySelector(".hint")?.remove();
  const target = st.type === "fallen" ? $("recapGrid") || $("feed") : $("feed");
  target.insertAdjacentHTML("beforeend", itemHTML(st, fresh));
  if (st.type === "win") fillResultAd();
}
function rebuild() {
  if (idx < 0) return;
  let h = idx; while (h > 0 && !isHead(game.steps[h])) h--;
  renderHead(game.steps[h]);
  $("feed").innerHTML = headBody(game.steps[h]);
  for (let i = h + 1; i <= idx; i++) appendItem(game.steps[i], false);
  fillResultAd();
  if (idx !== h && game.steps[idx].type !== "win") $("pLeft").innerHTML = tx("left", game.steps[idx].left);
  renderSide(false); updateControls(); window.scrollTo(0, 0);
}
function playSound(st) {
  if (st.type === "phase") return sfx.phase();
  if (st.type === "win") { ambient(false); return sfx.win(); }
  if (st.type === "fallen") return GM().deathSfx === "bell" ? sfx.bell() : sfx.cannon();
  if (st.type === "recap") return st.ids.length ? null : sfx.tick();
  const ev = st.ev, rels = ev.rel.map((r) => r[2]);
  if (ev.kind === "myth") return sfx.roar();
  if (ev.tamed || ev.kind === "tame") return sfx.tame();
  if (ev.kind === "escape" || ev.saver != null) return sfx.escape();
  if (ev.kind === "plan") return sfx.plan();
  if (ev.kind === "revenge") { sfx.betray(); return sfx.hit(); }
  if (ev.kind === "duel") return sfx.hit();
  if (ev.battle) return ev.battle.stage === "start" ? sfx.horn() : sfx.clash();
  if ((ev.house || []).some((h) => h[0] === "war")) return sfx.war();
  if ((ev.house || []).length) return sfx.ally();
  if (ev.k.length) { if (ev.kind === "betray") sfx.betray(); return sfx.hit(); }
  if (rels.includes("couple")) return sfx.love();
  if (ev.kind === "heartbreak" || rels.includes("split")) return sfx.heartbreak();
  if (ev.kind === "mourn" || ev.kind === "worse" || ev.kind === "despair") return sfx.mourn();
  if (ev.kind === "lift") return sfx.ally();
  if (ev.kind === "relief") return sfx.item();
  if (rels.includes("enemy")) return sfx.betray();
  if (ev.al != null || rels.includes("friend")) return sfx.ally();
  if (ev.got.length || ev.stolen.length || (ev.lv || []).length) return sfx.item();
  sfx.tick();
}
function advance() {
  if (!game || idx >= game.steps.length - 1) return stopAuto();
  idx++;
  const st = game.steps[idx];
  if (isHead(st)) { renderHead(st); $("feed").innerHTML = headBody(st); window.scrollTo({ top: 0, behavior: "smooth" }); }
  else { appendItem(st, true); requestAnimationFrame(revealLast); }
  if (st.type !== "win") $("pLeft").innerHTML = tx("left", st.left);
  renderSide(true); playSound(st); updateControls();
  if (idx === game.steps.length - 1) stopAuto();
}
// Deja el último evento justo encima de la barra de controles (y por debajo del mapa fijo, si lo hay).
function revealLast() {
  const feed = $("feed"), last = feed.querySelector(".recap .fl:last-child") || feed.lastElementChild;
  if (!last) return;
  const r = last.getBoundingClientRect(), bottomLimit = $("ctrl").getBoundingClientRect().top - 10;
  const topLimit = (game.map ? $("mapBox").getBoundingClientRect().bottom : 70) + 8;
  if (r.bottom > bottomLimit) window.scrollBy({ top: r.bottom - bottomLimit, behavior: "smooth" });
  else if (r.top < topLimit) window.scrollBy({ top: r.top - topLimit, behavior: "smooth" });
}
function jumpTo(i) {
  idx = Math.min(i, game.steps.length - 1); rebuild();
  playSound(game.steps[idx].type === "win" ? game.steps[idx] : { type: "phase" });
  if (idx === game.steps.length - 1) stopAuto();
}
function skipPhase() {
  let i = idx + 1;
  while (i < game.steps.length - 1 && !isHead(game.steps[i + 1])) i++;
  idx = Math.min(i, game.steps.length - 1); rebuild();
}

/* ---------- mapa (modo experimental) ---------- */
// Pequeños dibujos de cada bioma (se repiten por casilla con un poco de azar fijo).
const BIO_ART = {
  city: '<rect x="-10" y="-8" width="7" height="18" fill="#3d424d"/><rect x="-2" y="-14" width="8" height="24" fill="#474d59"/><rect x="7" y="-3" width="5" height="13" fill="#3d424d"/><path d="M-8.5 -5h1.5M-6 -5h1.5M-8.5 -1h1.5M-6 -1h1.5M-8.5 3h1.5M-6 3h1.5M0 -11h1.5M3 -11h1.5M0 -7h1.5M3 -7h1.5M0 -3h1.5M3 -3h1.5M0 1h1.5M3 1h1.5M0 5h1.5M3 5h1.5M8.5 0h1.5M8.5 4h1.5" stroke="#e8d27a" stroke-width="1.6" opacity=".7"/>',
  suburb: '<path d="M-9 1 L-4 -5 L1 1Z" fill="#9b5a46"/><rect x="-8" y="1" width="8" height="7" fill="#c9b79c"/><rect x="-5.5" y="4" width="3" height="4" fill="#5a4636"/><path d="M2 3 L6.5 -2 L11 3Z" fill="#7d4f42"/><rect x="3" y="3" width="7" height="6" fill="#b8a78d"/>',
  forest: '<path d="M0-11 L8 3 H-8Z" fill="#1f5230"/><path d="M0-6 L9 8 H-9Z" fill="#245f37"/><rect x="-1.5" y="8" width="3" height="4" fill="#4b3622"/>',
  meadow: '<path d="M-6 6 Q-5 -2 -3 6 M0 6 Q1 -4 2 6 M5 6 Q6 0 7 6" stroke="#9cc25a" stroke-width="1.6" fill="none"/><circle cx="-2" cy="-1" r="1.6" fill="#ffe27a"/>',
  lake: '<path d="M-6 0 Q-3 -2 0 0 T6 0" stroke="#9fd0f5" stroke-width="1.4" fill="none"/>',
  swamp: '<ellipse cx="0" cy="6" rx="9" ry="3" fill="#2d4437"/><path d="M-4 6 V-6 M0 6 V-9 M4 6 V-4" stroke="#7d8f5a" stroke-width="1.6"/><ellipse cx="0" cy="-10" rx="1.6" ry="3" fill="#8b6a3e"/>',
  mountain: '<path d="M-11 9 L-2 -9 L7 9Z" fill="#55525c"/><path d="M-5.5 -2 L-2 -9 L1.5 -2 L-1 -4Z" fill="#e8eef5"/><path d="M1 9 L7 -2 L13 9Z" fill="#4a4751"/>',
  ruins: '<rect x="-8" y="-6" width="4" height="15" fill="#9a7b62"/><rect x="2" y="0" width="4" height="9" fill="#9a7b62"/><path d="M-9 -7 H-3 M1 -1 H7" stroke="#b89a7f" stroke-width="2"/>',
  desert: '<path d="M-11 6 Q-4 -3 3 6 M-2 8 Q5 1 11 8" stroke="#d8b26e" stroke-width="1.8" fill="none"/><path d="M6 -6 V4 M6 -2 H9 V-5 M6 0 H3 V-3" stroke="#5d8a3a" stroke-width="1.8" fill="none"/>',
  caves: '<path d="M-10 9 Q-10 -8 0 -8 Q10 -8 10 9Z" fill="#2b2731"/><path d="M-5 9 Q-5 -2 0 -2 Q5 -2 5 9Z" fill="#0d0b10"/>'
};
const seeded = (n) => { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };
function buildMap() {
  const box = $("mapBox");
  if (!game.map) { box.hidden = true; box.innerHTML = ""; return; }
  const M2 = game.map, W = M2.w * 100, H = M2.h * 100, bio = GM().biomes;
  const zones = M2.zones.map((z, i) => {
    const shade = (seeded(i * 13) - 0.5) * 0.18, X0 = z.x * 100, Y0 = z.y * 100;
    // El lago se dibuja como una laguna con orilla: la gente queda en la orilla, no en mitad del agua.
    const pond = z.bio === "lake" || z.bio === "swamp";
    const art = pond
      ? `<ellipse cx="${X0 + 50}" cy="${Y0 + 36}" rx="${38 + seeded(i) * 6}" ry="${20 + seeded(i * 5) * 5}" fill="${z.bio === "lake" ? "#2c6fa6" : "#3f5a4a"}" stroke="${z.bio === "lake" ? "#d8c28a" : "#2a3a30"}" stroke-width="3"/>` +
        [0, 1].map((k) => `<g transform="translate(${X0 + 34 + k * 30} ${Y0 + 32 + k * 8})" opacity=".8">${BIO_ART[z.bio]}</g>`).join("")
      : [0, 1, 2].map((k) => { const x = X0 + 18 + seeded(i * 3 + k) * 64, y = Y0 + 28 + seeded(i * 7 + k) * 26; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(0.9 + seeded(i + k) * 0.5).toFixed(2)})" opacity=".75">${BIO_ART[z.bio]}</g>`; }).join("");
    const ground = z.bio === "lake" ? "#5f7f3a" : z.bio === "swamp" ? "#4c5f3c" : bio[z.bio].c;
    return `<g class="zone" data-z="${i}"><rect x="${X0}" y="${Y0}" width="100" height="100" fill="${shadeHex(ground, shade)}"/>${art}<text x="${z.x * 100 + 6}" y="${z.y * 100 + 14}">${esc(z.name[S.lang])}</text>${z.special && LIFE.PLACES[z.special.k] ? `<g class="place" transform="translate(${X0 + 86} ${Y0 + 26})"><circle r="9"/><use href="#i-${LIFE.PLACES[z.special.k].icon}" x="-6" y="-6" width="12" height="12"/></g>` : ""}${z.comm ? `<g class="comm" transform="translate(${X0 + 86} ${Y0 + 28})"><circle r="9"/><path d="M-4 5V-5M-4 -5h8l-2 3 2 3h-8"/></g>` : ""}</g>`;
  }).join("");
  const dots = game.P.map((p) => `<g class="pd" id="pd${p.id}" data-pid="${p.id}" aria-label="${esc(p.name)}"><g class="pdi"><circle r="12" fill="hsl(${hue(p.name)} 55% 42%)"/><text y="4.5">${esc(initials(p.name))}</text></g></g>`).join("");
  // Estandartes de ejército (Guerra de Casas): uno por casa, marcha con la mayoría de los suyos.
  const armies = game.houses ? [...new Set(game.P.map((p) => p.g))].map((g) => `<g class="army" id="army${g}" style="opacity:0"><g class="armyi"><path class="pole" d="M0 10V-18"/><path class="flag" d="M0 -18h16l-4 6 4 6H0z" fill="${houseColor(g)}"/><circle r="9" cy="10" fill="#0b0d12" stroke="${houseColor(g)}"/><text y="13.5" id="armyN${g}"></text></g></g>`).join("") : "";
  // Dos capas: el mapa (casi estático) y los jugadores encima, para que moverlos no repinte todo el mapa.
  box.innerHTML = `<div class="mapstage"><svg class="mapbase" viewBox="0 0 ${W} ${H}" style="--rows:${game.map.h}" role="img" aria-label="${esc(tx("mapLbl"))}">
    <defs><mask id="stMask"><rect width="${W}" height="${H}" fill="#fff"/><circle id="stHole" fill="#000"/></mask>
    <pattern id="stPat" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="14" height="14" fill="rgba(120,60,220,.42)"/><rect width="5" height="14" fill="rgba(170,110,255,.35)"/></pattern>
    <clipPath id="mapClip"><rect width="${W}" height="${H}" rx="16"/></clipPath></defs>
    <g clip-path="url(#mapClip)">${zones}<g id="mapTerr"></g><path class="grid" d="${Array.from({ length: M2.w - 1 }, (_, i) => `M${(i + 1) * 100} 0V${H}`).join("")}${Array.from({ length: M2.h - 1 }, (_, i) => `M0 ${(i + 1) * 100}H${W}`).join("")}"/>
    <rect id="mapHl" width="96" height="96" rx="10" fill="none" opacity="0"/><g id="mapGraves"></g><g id="mapBases"></g><g id="mapWalk"></g><g id="mapBeast"></g>${GM().noStorm ? "" : `<rect width="${W}" height="${H}" fill="url(#stPat)" mask="url(#stMask)" class="storm"/><circle id="stNext" fill="none"/><circle id="stRing" fill="none"/>`}</g></svg>
    <svg class="mapdots" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g id="mapDots">${dots}</g><g id="mapArmies">${armies}</g><g id="mapBattle"></g></svg><div class="wxfx" id="wxfx" aria-hidden="true"><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="fl"></i><span class="wxlbl" id="wxLbl"></span></div></div>
    <div class="mtip" id="mapTip" hidden></div>
    <div class="legend">${Object.entries(bio).filter(([k]) => M2.zones.some((z) => z.bio === k)).map(([, b]) => `<span><i style="background:${b.c}"></i>${esc(b.n[S.lang])}</span>`).join("")}${GM().noStorm ? "" : `<span><i class="lst"></i>${esc(stormTx("lbl"))}</span><span><i class="lnext"></i>${esc(tx("nextStorm"))}</span>`}<span><svg class="ico"><use href="#i-base"/></svg>${esc(tx("baseLbl"))}</span>${GM().zombies ? `<span><i class="lwalk"></i>${esc(tx("walkersLbl"))}</span>` : ""}${GM().territory ? `<span><i class="lterr"></i>${esc(tx("terrLbl"))}</span>` : ""}${M2.zones.some((z) => z.comm) ? `<span><i class="lcomm"></i>${esc(tx("commLbl"))}</span>` : ""}<span><i class="lgrave"></i>${esc(tx("graveLbl"))}</span></div>`;
  box.hidden = false;
  bindMapHover();
}
// Ficha instantánea al pasar el ratón (o tocar) un jugador, una zona, una base o una tumba.
// Inventario agrupado: agua y comida se acumulan y se muestran con su cantidad.
const invGroups = (inv) => { const m = new Map(); inv.forEach((it) => m.set(it, (m.get(it) || 0) + 1)); return [...m]; };
const qty = (n) => (n > 1 ? `<b class="qty">${n}</b>` : "");
// Provisiones (agua y comida) en una pastilla aparte con su cantidad escrita; el resto, como iconos.
const SUP = ["water", "food"];
function supHTML(inv, items) {
  const parts = SUP.map((k) => [k, inv.filter((i) => i === k).length]).filter(([, n]) => n);
  if (!parts.length) return "";
  const t = parts.map(([k, n]) => `${items[k][S.lang]}: ${n}`).join(" · ");
  return `<span class="sup" title="${esc(tx("supplies"))} — ${esc(t)}">${parts.map(([k, n]) => `<span style="color:${items[k].c}">${icon(k)}<b>${n}</b></span>`).join("")}</span>`;
}
function mapTipHTML(target) {
  const st = game.steps[idx], s = st.s;
  const pd = target.closest(".pd");
  if (pd) {
    const p = P(+pd.dataset.pid), t = s.p[p.id];
    if (!t[0]) return null;
    const [, kills, , inv, partner, lv] = t, items = GM().items || {};
    const z = game.map.zones[s.m.z[p.id]];
    return `<div class="mt-h">${av(p, { al: t[2] })}<div><b>${esc(p.name)}</b>${t[18] ? ` <em class="nick">«${esc(t[18][S.lang])}»</em>` : ""}<small>${esc(gName(p.g))} · ${esc(z.name[S.lang])}</small></div></div>
      <div class="mt-r"><span class="lv">${esc(tx("lvShort", lv))}</span>${kills ? `<span class="k">${esc(tx("killsN", kills))}</span>` : ""}${moodHTML(p, t[10])}${healthHTML(p, t)}</div>
      ${(t[20] || p.traits).length ? `<div class="mt-r">${traitChips(t[20] || p.traits, "sm")}</div>` : ""}
      ${p.like ? `<div class="mt-r life"><small>${lifeLine(p, t)}</small></div>` : ""}
      ${t[17] && COMP.STRATS[t[17][1]] ? `<div class="mt-r"><small>${esc(COMP.STRATS[t[17][1]].d[S.lang])}</small></div>` : ""}
      ${partner != null && s.p[partner][0] ? `<div class="mt-r pt">${icon("heart")}${esc(P(partner).name)}</div>` : ""}
      ${inv.length ? `<div class="mt-r inv">${supHTML(inv, items)}${invGroups(inv.filter((i) => !SUP.includes(i))).map(([it]) => items[it] ? `<i style="color:${items[it].c}" title="${esc(items[it][S.lang])}">${icon(it)}</i>` : "").join("")}<small>${esc(invGroups(inv).map(([it, n]) => (items[it] ? items[it][S.lang] : it) + (n > 1 ? " ×" + n : "")).join(", "))}</small></div>` : ""}`;
  }
  const g = target.closest(".grave, .base");
  if (g) return `<b>${esc(g.querySelector("title")?.textContent || "")}</b>`;
  const zg = target.closest(".zone");
  if (zg) {
    const i = +zg.dataset.z, z = game.map.zones[i], [cx, cy, r] = s.m.st || [0, 0, 1e9];
    const here = game.P.filter((p) => s.p[p.id][0] && s.m.z[p.id] === i);
    const ws = (s.m.w || []).filter((w) => w[0] === i), wr = ws.filter((w) => w[1] >= 0).map((w) => P(w[1]).name);
    const own = s.m.t ? s.m.t[i] : null;
    const commLine = z.comm ? `<small class="mt-comm">${esc(tx("commLbl"))}</small>` : "";
    const ownLine = own == null ? commLine : `<small style="color:${own >= 0 ? houseColor(own) : "var(--mute)"}">${esc(own >= 0 ? tx("landsOf", gName(own)) : tx("noLord"))}</small>`;
    const walkLine = ws.length ? `<small class="mt-walk">${esc(tx("walkersHere", ws.length, wr.join(", ")))}</small>` : "";
    const inside = Math.hypot(z.x * 100 + 50 - cx, z.y * 100 + 50 - cy) <= r;
    return `<b>${esc(z.name[S.lang])}</b>${z.special && LIFE.PLACES[z.special.k] ? `<small class="plc">${esc(LIFE.PLACES[z.special.k][S.lang])}</small>` : ""}${s.bt && s.bt[0] === i ? `<small class="plc bst">${esc(s.bt[1][S.lang])}</small>` : ""}<small>${esc(GM().biomes[z.bio].n[S.lang])}${inside ? "" : " · " + esc(stormTx("inStorm"))}</small>${ownLine}${walkLine}${here.length ? `<div class="mt-r">${here.map((p) => av(p)).join("")}</div>` : `<small>${esc(tx("nobodyHere"))}</small>`}`;
  }
  return null;
}
function bindMapHover() {
  const box = $("mapBox"), svg = box.querySelector(".mapstage"), tip = $("mapTip");
  let last = null;
  const place = (e) => {
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(6, Math.min(r.width - w - 6, x + (x > r.width / 2 ? -w - 14 : 14))) + "px";
    tip.style.top = Math.max(6, Math.min(r.height - h - 6, y - h / 2)) + "px";
  };
  const show = (e) => {
    const t = e.target.closest(".pd, .grave, .base, .zone");
    if (t !== last) {
      last = t;
      svg.classList.remove("focus");
      svg.querySelectorAll(".pd.mate").forEach((d) => d.classList.remove("mate"));
      const html = t && idx >= 0 ? mapTipHTML(t) : null;
      if (!html) { tip.hidden = true; return; }
      tip.innerHTML = html; tip.hidden = false;
      // Al señalar a alguien, se resaltan los suyos (equipo, alianza o pareja).
      if (t.classList.contains("pd")) {
        const s = game.steps[idx].s, p = P(+t.dataset.pid), al = s.p[p.id][2];
        svg.classList.add("focus");
        game.P.forEach((q) => { if (s.p[q.id][0] && (q === p || (al != null && s.p[q.id][2] === al) || (game.teams && q.g === p.g) || s.p[p.id][4] === q.id)) $("pd" + q.id).classList.add("mate"); });
      }
    }
    if (!tip.hidden) place(e);
  };
  svg.addEventListener("pointermove", show);
  svg.addEventListener("pointerdown", show);
  svg.addEventListener("pointerleave", () => { last = null; tip.hidden = true; svg.classList.remove("focus"); svg.querySelectorAll(".pd.mate").forEach((d) => d.classList.remove("mate")); });
}
// La capa del tiempo ocupa exactamente el dibujo del mapa (no los márgenes de alrededor).
function fitWx() {
  const fx = $("wxfx"), base = document.querySelector(".mapbase"), stage = document.querySelector(".mapstage");
  if (!fx || !base || !stage) return;
  const a = base.getBoundingClientRect(), s0 = stage.getBoundingClientRect();
  // El dibujo conserva sus proporciones dentro del svg: se calcula el área real que ocupa.
  const vb = base.viewBox.baseVal, k = Math.min(a.width / vb.width, a.height / vb.height), w = vb.width * k, h = vb.height * k;
  fx.style.left = `${a.left - s0.left + (a.width - w) / 2}px`; fx.style.top = `${a.top - s0.top + (a.height - h) / 2}px`;
  fx.style.width = `${w}px`; fx.style.height = `${h}px`; fx.style.right = fx.style.bottom = "auto";
}
window.addEventListener("resize", () => { if (game && game.map) fitWx(); });
function updateMap() {
  if (!game.map || idx < 0) return;
  const st = game.steps[idx], s = st.s, m = s.m, bio = GM().biomes;
  // Sin tormenta (Casas, Zombis), todo el mapa cuenta como zona segura.
  const [cx, cy, r, rn] = m.st || [0, 0, 1e9, 1e9];
  if (m.st) {
    const circ = (id, rad) => { const c = $(id); c.setAttribute("cx", cx); c.setAttribute("cy", cy); c.setAttribute("r", rad); c.style.cx = cx + "px"; c.style.cy = cy + "px"; c.style.r = rad + "px"; };
    circ("stHole", r); circ("stRing", r); circ("stNext", rn ?? r);
  }
  const byZone = {}, graves = {};
  game.P.forEach((p) => { const z = m.z[p.id]; if (s.p[p.id][0]) (byZone[z] = byZone[z] || []).push(p); else (graves[z] = graves[z] || []).push(p); });
  // Cada uno ocupa su propio sitio dentro de la zona (fijo mientras no se mueva de zona);
  // quienes protagonizan el evento actual se juntan en el centro de la escena.
  const pos = {};
  for (const [zi, list] of Object.entries(byZone)) {
    const Z = game.map.zones[zi], pond = Z.bio === "lake" || Z.bio === "swamp";
    const pts = list.map((p) => ({ p, x: Z.x * 100 + 14 + seeded(p.id * 31 + +zi * 7) * 72, y: Z.y * 100 + (pond ? 66 : 30) + seeded(p.id * 17 + +zi * 13) * (pond ? 24 : 58) }));
    // Se separan un poco para no taparse.
    for (let it = 0; it < 12; it++) for (const a of pts) for (const b of pts) if (a !== b) {
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 0.1;
      if (d < 20) { const k = (20 - d) / 2 / d; a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; }
    }
    for (const q of pts) pos[q.p.id] = { x: Math.max(Z.x * 100 + 11, Math.min(Z.x * 100 + 89, q.x)), y: Math.max(Z.y * 100 + (pond ? 62 : 26), Math.min(Z.y * 100 + 89, q.y)) };
  }
  const ev = st.type === "ev" ? st.ev : null;
  if (ev && ev.kind !== "travel" && ev.kind !== "global" && ev.ids.length > 1) {
    const ids = ev.ids.filter((id) => pos[id] || ev.k.includes(id));
    const anchor = ids.map((id) => pos[id]).filter(Boolean);
    if (anchor.length) {
      const cx = anchor.reduce((a, b) => a + b.x, 0) / anchor.length, cy = anchor.reduce((a, b) => a + b.y, 0) / anchor.length;
      ids.forEach((id, k) => { if (pos[id]) pos[id] = { x: cx + (k - (ids.length - 1) / 2) * 15, y: cy + (k % 2 ? 6 : -6) }; });
    }
  }
  game.P.forEach((p) => {
    const g = $("pd" + p.id), alive = s.p[p.id][0];
    g.classList.toggle("gone", !alive);
    if (!alive) { g.classList.remove("act", "mate"); return; }
    const { x, y } = pos[p.id];
    g.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    g.classList.toggle("act", !!ev && ev.ids.includes(p.id));
    g.style.opacity = "";
    const al = s.p[p.id][2];
    g.querySelector("circle").setAttribute("stroke", al != null ? ALLY_COLORS[al % 8] : "#0b0d12");
  });
  // Tumbas: dónde cayó cada uno.
  setHTML($("mapGraves"), Object.entries(graves).map(([z, ps]) => {
    const Z = game.map.zones[z];
    return ps.slice(0, 8).map((p, k) => `<g class="grave" transform="translate(${Z.x * 100 + 92 - (k % 8) * 10} ${Z.y * 100 + 26})"><path d="M-3.5 0V-6a3.5 3.5 0 0 1 7 0V0Z" fill="#c9ced8" stroke="#0b0d12" stroke-width="1"/><title>${esc(tx("graveOf", p.name))}</title></g>`).join("");
  }).join(""));
  const perZone = {};
  setHTML($("mapBases"), m.b.map(([id, z, members, alive, owner, castle]) => {
    const Z = game.map.zones[z], k = (perZone[z] = (perZone[z] || 0) + 1) - 1;
    const x = Z.x * 100 + 14 + k * 20, y = Z.y * 100 + 36;
    const names = castle ? gName(owner) : members.map((i) => P(i).name).join(", ");
    const shape = castle ? "M-11 10 V-4 H-8 V-8 H-5 V-4 H-2 V-8 H2 V-4 H5 V-8 H8 V-4 H11 V10 Z" : "M-10 2 L0 -9 L10 2 V10 H-10 Z";
    const title = castle ? `${GM().castleName[S.lang]} · ${names}` : tx(alive ? "baseOf" : "baseRuin", names);
    return `<g class="base${alive ? "" : " down"}" transform="translate(${x} ${y})"><path d="${shape}" fill="${alive ? houseColor(owner) : "#555"}" stroke="#0b0d12" stroke-width="2"/><rect x="-3" y="3" width="6" height="7" fill="#0b0d12" opacity=".6"/>${alive ? "" : `<path d="M-8 -6 L8 8 M8 -6 L-8 8" stroke="#ff4b3a" stroke-width="2.5"/>`}<title>${esc(title)}</title></g>`;
  }).join(""));
  // Ejércitos: estandarte en la zona donde está la mayoría de cada casa; tamaño según su fuerza.
  if (game.houses && s.h) {
    const spot = {};
    for (const g of new Set(game.P.map((p) => p.g))) {
      const el = $("army" + g); if (!el) continue;
      const ms = game.P.filter((p) => p.g === g && s.p[p.id][0]);
      if (!ms.length) { el.style.opacity = 0; continue; }
      const cnt = {}; ms.forEach((p) => { const zz = s.m.z[p.id]; cnt[zz] = (cnt[zz] || 0) + 1; });
      const zz = +Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], Z = game.map.zones[zz], k = (spot[zz] = (spot[zz] || 0) + 1) - 1;
      const army = s.h[g][0], sc = 0.75 + army / 160;
      el.style.transform = `translate(${Z.x * 100 + 50 + (k % 2 ? 22 : -4) * (k ? 1 : 0) + (k > 1 ? -26 : 0)}px, ${Z.y * 100 + 34}px) scale(${sc.toFixed(2)})`;
      el.style.opacity = 1;
      $("armyN" + g).textContent = army;
      el.querySelector("title")?.remove();
      el.insertAdjacentHTML("beforeend", `<title>${esc(tx("armyOf", gName(g), army))}</title>`);
    }
  }
  // Batalla en curso: espadas cruzadas sobre la zona.
  const bt = st.type === "ev" && st.ev.battle;
  setHTML($("mapBattle"), bt ? (() => { const Z = game.map.zones[bt.z], c = bt.stage === "end" ? houseColor(bt.win) : "#ff4b3a"; return `<g class="bmark ${bt.stage}" transform="translate(${Z.x * 100 + 50} ${Z.y * 100 + 50})"><circle r="44" fill="none" stroke="${c}"/><g class="sw"><path d="M-16 -16L16 16M16 -16L-16 16"/><path d="M-19 -9l10 -10M9 19l10 -10M19 -9l-10 -10M-9 19l-10 -10"/></g></g>`; })() : "");
  // Territorios: cada zona, del color de la casa que la gobierna.
  if (m.t) setHTML($("mapTerr"), m.t.map((g, zi) => {
    if (g < 0) return "";
    const Z = game.map.zones[zi], c = houseColor(g);
    return `<rect class="terr" x="${Z.x * 100 + 2}" y="${Z.y * 100 + 2}" width="96" height="96" rx="6" fill="${c}" stroke="${c}"/>`;
  }).join(""));
  // Caminantes: hasta 6 por zona (los que fueron participantes, con sus iniciales).
  if (m.w) {
    const per = {};
    for (const w of m.w) (per[w[0]] = per[w[0]] || []).push(w[1]);
    setHTML($("mapWalk"), Object.entries(per).map(([zz, list]) => {
      const Z = game.map.zones[zz];
      list.sort((a, b) => b - a);
      const shown = list.slice(0, 6).map((of, k) => {
        const x = Z.x * 100 + 10 + (k % 6) * 11, y = Z.y * 100 + 92;
        return of >= 0 ? `<g class="walk risen" transform="translate(${x} ${y - 2})"><circle r="6"/><text y="2.6">${esc(initials(P(of).name).slice(0, 1))}</text></g>` : `<g class="walk" transform="translate(${x} ${y - 1})"><circle r="5"/></g>`;
      }).join("");
      return shown + (list.length > 6 ? `<text class="walkn" x="${Z.x * 100 + 66}" y="${Z.y * 100 + 96}">+${list.length - 6}</text>` : "");
    }).join(""));
  }
  // Tiempo sobre el mapa: lluvia, nieve, niebla, calor, tormenta, viento, luna llena; y la noche.
  if ($("wxfx")) {
    let wk = null, ph = null; for (let h = idx; h >= 0 && (!wk || !ph); h--) { const x = game.steps[h]; if (!wk && x.w) wk = x.w; if (!ph && x.type === "phase") ph = x.ph; }
    const fx = $("wxfx"), night = ph === "n" || wk === "moon";
    fitWx();
    const cls = `wxfx${wk ? " wx-" + wk : ""}${night ? " night" : ""}`;
    if (fx.dataset.c !== cls) { fx.className = cls; fx.dataset.c = cls; }
    const wx = wk && LIFE.WEATHER[wk]; $("wxLbl").textContent = wx ? wx[S.lang] : "";
    if (st.type === "ev" && st.ev.bolt) { fx.classList.remove("bolt"); void fx.offsetWidth; fx.classList.add("bolt"); }
  }
  if ($("mapBeast")) { const bt = s.bt; setHTML($("mapBeast"), bt ? (() => { const Z = game.map.zones[bt[0]]; return `<g class="beast" transform="translate(${Z.x * 100 + 82} ${Z.y * 100 + 70})"><title>${esc(bt[1][S.lang])}</title><circle r="12"/><use href="#i-paw" x="-8" y="-8" width="16" height="16"/></g>`; })() : ""); }
  const z = st.type === "ev" ? st.ev.z : null, glob = st.type === "ev" && st.ev.kind === "global";
  const hl = $("mapHl");
  if (z != null) { const Z = game.map.zones[z]; hl.setAttribute("x", Z.x * 100 + 2); hl.setAttribute("y", Z.y * 100 + 2); hl.style.opacity = 1; hl.classList.toggle("boom", glob); } else hl.style.opacity = 0;
  document.querySelectorAll("#mapBox .zone").forEach((g) => {
    const i = +g.dataset.z, zz = game.map.zones[i], inside = Math.hypot(zz.x * 100 + 50 - cx, zz.y * 100 + 50 - cy) <= r;
    g.classList.toggle("hl", i === z); g.classList.toggle("boom", glob && i === z);
    const people = (byZone[i] || []).map((p) => p.name).join(", ");

  });
}

/* ---------- gráficas: favoritos y evolución ---------- */
// Paleta validada para el fondo oscuro del panel (5 series, en orden fijo).
const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"];
// Fuerza de cada participante en un momento de la partida, a partir de todo lo que se sabe de él.
function strength(p, s) {
  const t = s.p[p.id]; if (!t[0]) return null;
  const [, kills, al, inv, partner, lv, wounds, hunger, thirst, cond, mood] = t;
  const items = GM().items || {};
  const f = {};
  f.lv = lv * 1.0;
  f.weapon = Math.max(0, ...inv.map((i) => (items[i] && items[i].pow) || 0)) * 1.2;
  f.items = new Set(inv).size * 0.3 + (inv.length - new Set(inv).size) * 0.12 + (inv.includes("shield") ? 0.8 : 0) + (inv.includes("medkit") ? 0.5 : 0);
  f.kills = kills * 0.6;
  f.health = -(cond || 0) * 1.1;
  f.mood = mood != null && game.cfg.mood ? (mood - 55) / 22 : 0;
  const tr = p.traits;
  f.traits = (tr.includes("strong") ? 1.8 : 0) + (tr.includes("lucky") ? 1.8 : 0) + (tr.includes("cunning") ? 0.8 : 0) - (tr.includes("clumsy") ? 1.4 : 0) - (tr.includes("cowardly") ? 0.8 : 0);
  f.allies = game.P.filter((q) => q !== p && s.p[q.id][0] && ((al != null && s.p[q.id][2] === al) || (game.teams && !game.houses && q.g === p.g) || partner === q.id)).length * 0.6;
  if (game.houses && s.h) { const h = s.h[p.g]; f.house = h[0] / 20 + h[1] / 45 + h[2] / 45; }
  if (game.map && s.m) {
    const z = game.map.zones[s.m.z[p.id]], [cx, cy, r] = s.m.st || [0, 0, 1e9];
    f.zone = Math.hypot(z.x * 100 + 50 - cx, z.y * 100 + 50 - cy) <= r ? 0.8 : -2;
    if (s.m.b.some((b) => b[3] && b[1] === s.m.z[p.id] && b[2].includes(p.id))) f.zone += 1;
  }
  return { total: Object.values(f).reduce((a, b) => a + b, 0), f };
}
// Probabilidades por persona o, si se juega por equipos/casas, por grupo.
function odds(st) {
  const s = st.s, byTeam = game.teams;
  if (st.type === "win") {
    const w = P(st.w);
    return [{ key: byTeam ? "g" + w.g : "p" + w.id, label: byTeam ? gName(w.g) : w.name, ps: byTeam ? game.P.filter((p) => p.g === w.g && s.p[p.id][0]) : [w], pct: 100, f: null }];
  }
  const rows = new Map();
  for (const p of game.P) {
    const k = strength(p, s); if (!k) continue;
    const key = byTeam ? "g" + p.g : "p" + p.id;
    if (!rows.has(key)) rows.set(key, { key, label: byTeam ? gName(p.g) : p.name, ps: [], w: 0, f: {} });
    const r = rows.get(key);
    r.ps.push(p); r.w += Math.exp(k.total / 2.2);
    for (const [n, v] of Object.entries(k.f)) r.f[n] = (r.f[n] || 0) + v;
  }
  const tot = [...rows.values()].reduce((a, r) => a + r.w, 0) || 1;
  for (const r of rows.values()) for (const n in r.f) r.f[n] /= r.ps.length; // media por integrante
  return [...rows.values()].map((r) => ({ ...r, pct: (100 * r.w) / tot })).sort((a, b) => b.pct - a.pct);
}
const pctTxt = (v) => (v >= 10 ? Math.round(v) : v >= 1 ? v.toFixed(1) : v > 0 ? "<1" : "0") + "%";
function statsHTML(st) {
  const now = odds(st);
  const top = now.slice(0, 8), max = Math.max(...top.map((r) => r.pct), 1);
  const factorNames = tx("factors");
  const fav = top.map((r, i) => {
    const why = r.f ? Object.entries(r.f).filter(([, v]) => Math.abs(v) >= 0.3).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4).map(([n, v]) => `${factorNames[n]} ${v > 0 ? "+" : ""}${v.toFixed(1)}`).join(" · ") : "";
    return `<li title="${esc(why)}"><div class="avs">${r.ps.slice(0, 3).map((p) => av(p)).join("")}</div><div class="fb"><span class="fn">${esc(r.label)}</span><span class="pbar"><i style="width:${Math.max(2, (100 * r.pct) / max)}%"></i></span>${why ? `<small>${esc(why)}</small>` : ""}</div><b class="fp">${pctTxt(r.pct)}</b></li>`;
  }).join("");
  // Evolución: un punto por cada fase vista hasta ahora.
  const marks = [];
  for (let i = 0; i <= idx; i++) if (game.steps[i].type === "phase" || i === idx) marks.push(i);
  const series = now.slice(0, 5).map((r, k) => ({ key: r.key, label: r.label, color: SERIES[k], pts: marks.map((i) => (odds(game.steps[i]).find((o) => o.key === r.key) || { pct: 0 }).pct) }));
  const alive = marks.map((i) => game.steps[i].left);
  const killers = game.P.map((p) => [p, st.s.p[p.id][1]]).filter(([, k]) => k > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const kmax = killers.length ? killers[0][1] : 1;
  const labels = marks.map((i) => (game.steps[i].t ? game.steps[i].t[S.lang] : tx("resultTitle")));
  return `<div class="stats">
    <h4>${esc(tx("favTitle"))}</h4><p class="sh">${esc(tx("favHint"))}</p>
    <ol class="fav">${fav}</ol>
    ${marks.length > 1 ? `<h4>${esc(tx("oddsTitle"))}</h4>
    <div class="lg">${series.map((x) => `<span><i style="background:${x.color}"></i>${esc(x.label)}</span>`).join("")}</div>
    <div class="fig chart" data-chart="odds" data-labels='${esc(JSON.stringify(labels))}' data-series='${esc(JSON.stringify(series))}'><svg></svg><div class="ctip" hidden></div></div>
    <h4>${esc(tx("aliveTitle"))}</h4>
    <div class="fig chart small" data-chart="alive" data-labels='${esc(JSON.stringify(labels))}' data-series='${esc(JSON.stringify([{ key: "alive", label: tx("aliveTitle"), color: SERIES[0], pts: alive }]))}'><svg></svg><div class="ctip" hidden></div></div>` : `<p class="none">${esc(tx("statsSoon"))}</p>`}
    ${killers.length ? `<h4>${esc(tx("killsTitle"))}</h4><ol class="fav kills">${killers.map(([p, k]) => `<li><div class="avs">${av(p, { dead: !st.s.p[p.id][0] })}</div><div class="fb"><span class="fn">${esc(p.name)}</span><span class="pbar"><i style="width:${(100 * k) / kmax}%;background:${SERIES[1]}"></i></span></div><b class="fp">${k}</b></li>`).join("")}</ol>` : ""}
  </div>`;
}
// Gráficas de línea en SVG a tamaño real, con cruz y tooltip al pasar el cursor o tocar.
function bindCharts() {
  document.querySelectorAll("#sideBody .chart").forEach((box) => {
    const svg = box.querySelector("svg"), tip = box.querySelector(".ctip");
    const series = JSON.parse(box.dataset.series), labels = JSON.parse(box.dataset.labels), pct = box.dataset.chart === "odds";
    const draw = () => {
      const W = box.clientWidth, H = box.clientHeight, L = pct ? 30 : 26, R = 8, T = 8, B = 18;
      const n = labels.length, ymax = pct ? Math.max(10, Math.ceil(Math.max(...series.flatMap((x) => x.pts)) / 10) * 10) : Math.max(...series[0].pts);
      const x = (i) => L + (n === 1 ? 0 : (i * (W - L - R)) / (n - 1)), y = (v) => T + (H - T - B) * (1 - v / (ymax || 1));
      const ticks = [0, ymax / 2, ymax];
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${L - 5}" y="${y(t) + 3.5}" class="tk" text-anchor="end">${Math.round(t)}${pct ? "%" : ""}</text>`).join("") +
        `<text x="${L}" y="${H - 4}" class="tk">${esc(labels[0])}</text><text x="${W - R}" y="${H - 4}" class="tk" text-anchor="end">${esc(labels[n - 1])}</text>` +
        series.map((sr) => `<polyline fill="none" stroke="${sr.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${sr.pts.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/><circle cx="${x(n - 1)}" cy="${y(sr.pts[n - 1])}" r="4" fill="${sr.color}" stroke="var(--panel)" stroke-width="2"/>`).join("") +
        `<line class="cross" y1="${T}" y2="${H - B}" x1="-10" x2="-10"/>`;
      const cross = svg.querySelector(".cross");
      const move = (cx) => {
        const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round(((cx - r.left - L) / (W - L - R)) * (n - 1))));
        cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
        tip.innerHTML = `<b>${esc(labels[i])}</b>` + series.slice().sort((a, b) => b.pts[i] - a.pts[i]).map((sr) => `<span><i style="background:${sr.color}"></i>${esc(sr.label)} <em>${pct ? pctTxt(sr.pts[i]) : sr.pts[i]}</em></span>`).join("");
        tip.hidden = false;
        tip.style.left = Math.min(W - tip.offsetWidth - 4, Math.max(4, x(i) + 10 - (x(i) > W / 2 ? tip.offsetWidth + 20 : 0))) + "px";
      };
      svg.onpointermove = (e) => move(e.clientX);
      svg.onpointerdown = (e) => move(e.clientX);
      svg.onpointerleave = () => { tip.hidden = true; cross.setAttribute("x1", -10); cross.setAttribute("x2", -10); };
    };
    draw();
    new ResizeObserver(draw).observe(box);
  });
}

/* ---------- panel lateral ---------- */
function memLines(p) {
  const lines = p.mem.filter((m) => m.at <= idx).slice(-8).reverse().map((m) => {
    const lab = MEMORY_LABEL[m.t === "lost" && m.b == null ? "lostNo" : m.t]; if (!lab) return "";
    return `<li>${fillText(lab[S.lang], { A: p, B: m.b != null ? P(m.b) : null, X: m.x != null ? P(m.x) : null }, (q) => gName(q.g))}</li>`;
  }).join("");
  return lines || `<li class="none">${esc(tx("noMemory"))}</li>`;
}
function relRow([a, b, type, v]) {
  const [col, ic] = REL_STYLE[type];
  return `<div class="relrow" style="--rc:${col}"><div class="avs">${av(P(a))}${av(P(b))}</div><span class="rn"><span class="nm">${esc(P(a).name)}</span> · <span class="nm">${esc(P(b).name)}</span></span><span class="rv" title="${v}">${icon(ic)}</span></div>`;
}
// Ficha de una alianza: cada integrante con su nombre, grupo, nivel y estado.
function memberRow(p, s) {
  const t = s.p[p.id];
  return `<li>${av(p, { dead: !t[0] })}<span class="mi"><span class="nm">${esc(p.name)}</span><small>${esc(gName(p.g))} · ${esc(tx("lvShort", t[5]))}${t[1] ? ` · ${esc(tx("killsN", t[1]))}` : ""}</small></span><span class="mh">${t[0] ? moodHTML(p, t[10]) + healthHTML(p, t) : ""}</span></li>`;
}
function allianceCard(title, col, ps, s, extra = "") {
  return `<details class="alcard" style="--al:${col}"><summary><div class="avs">${ps.slice(0, 4).map((p) => av(p)).join("")}${ps.length > 4 ? `<span class="more">+${ps.length - 4}</span>` : ""}</div><span class="at"><b>${esc(title)}</b><small>${esc(tx("membersN", ps.length))}${extra}</small></span></summary><ul>${ps.map((p) => memberRow(p, s)).join("")}</ul></details>`;
}
function houseRows(s, type) {
  const rows = s.hs.filter((h) => h[2] === type);
  if (!rows.length) return `<p class="none">${esc(tx("noneYet"))}</p>`;
  const [col] = HOUSE_STYLE[type];
  const members = (g) => game.P.filter((p) => p.g === g && s.p[p.id][0]);
  return rows.map(([a, b]) => allianceCard(`${gName(a)} · ${gName(b)}`, col, [...members(a), ...members(b)], s)).join("");
}
function statBars(s, g) {
  const h = s.h[g];
  return `<div class="hstats">${["army", "wealth", "diplo"].map((k, i) => `<span title="${esc(tx("stats")[k])}: ${h[i]}" style="--c:${STAT_STYLE[k][0]}">${icon(STAT_STYLE[k][1])}<i><b style="width:${h[i]}%"></b></i><em>${h[i]}</em></span>`).join("")}</div>`;
}
function renderSide(fresh) {
  updateMap();
  const st = game.steps[idx], s = st.s, prevS = fresh && idx > 0 ? game.steps[idx - 1].s : s, m = GM();
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === tab));
  setHTML($("rLeft"), tx("left", st.left));
  if (tab === "stats") { if (setHTML($("sideBody"), statsHTML(st))) bindCharts(); return; }
  if (tab === "rel") {
    const groups = [["couple", tx("couples")], ["friend", tx("friendships")], ["enemy", tx("grudges")]];
    const al = new Map();
    game.P.forEach((p) => { const [alive, , a] = s.p[p.id]; if (alive && a != null) { if (!al.has(a)) al.set(a, []); al.get(a).push(p); } });
    const alliances = al.size ? [...al].map(([id, ps]) => allianceCard(tx("alliance", id + 1), ALLY_COLORS[id % 8], ps, s)).join("") : `<p class="none">${esc(tx("noAlliances"))}</p>`;
    const hsHTML = game.teams ? `<h4>${esc(tx(game.houses ? "houseWars" : "teamWars"))}</h4>${houseRows(s, "war")}<h4>${esc(tx(game.houses ? "houseAllies" : "teamAllies"))}</h4>${houseRows(s, "ally")}` : "";
    setHTML($("sideBody"), hsHTML + (game.cfg.rel ? groups.map(([k, label]) => {
      const rows = s.r.filter((r) => r[2] === k);
      return `<h4>${esc(label)} <small>${rows.length}</small></h4>${rows.length ? rows.map(relRow).join("") : `<p class="none">${esc(tx("noneYet"))}</p>`}`;
    }).join("") : `<p class="none">${esc(tx("relOff"))}</p>`) + `<h4>${esc(tx("alliances"))}</h4><div class="alls">${alliances}</div>`);
    return;
  }
  const hide = !!S.hideDead, nDead = game.P.filter((p) => !s.p[p.id][0]).length;
  const groups = [...new Set(game.P.map((p) => p.g))].filter((g) => !hide || game.P.some((p) => p.g === g && s.p[p.id][0]));
  const bar = `<div class="sidebar-tools"><button type="button" class="chip hide-dead${hide ? " on" : ""}" data-hidedead aria-pressed="${hide}">${icon(hide ? "x" : "users")}<span>${esc(tx(hide ? "showDead" : "hideDead", nDead))}</span></button></div>`;
  setHTML($("sideBody"), bar + groups.map((g) => {
    const mem = game.P.filter((p) => p.g === g && (!hide || s.p[p.id][0])).sort((a, b) => s.p[b.id][0] - s.p[a.id][0]);
    const wars = game.teams ? s.hs.filter((h) => h[2] === "war" && (h[0] === g || h[1] === g)).length : 0;
    return `<div class="rgroup"><b>${sigil(g)}${esc(gName(g))}${wars ? `<span class="atwar">${icon("sword")}${wars}</span>` : ""}${s.m && s.m.t ? `<span class="lands" style="--hc:${houseColor(g)}" title="${esc(tx("landsN", s.m.t.filter((o) => o === g).length))}">${icon("base")}${s.m.t.filter((o) => o === g).length}</span>` : ""}</b>${game.houses ? statBars(s, g) : ""}${mem.map((p) => {
      const [alive, k, a, inv, partner, lv] = s.p[p.id];
      const health = alive ? moodHTML(p, s.p[p.id][10]) + healthHTML(p, s.p[p.id]) : s.p[p.id][12] ? `<span class="need bit" style="--hc:#7fbf4a">${esc(tx("needs").walker)}</span>` : "";
      const old = prevS.p[p.id][3];
      const items = m.items && alive ? `<div class="inv">${supHTML(inv, m.items)}${invGroups(inv.filter((i) => !SUP.includes(i))).map(([it, n]) => `<i class="${old.filter((o) => o === it).length >= n ? "" : "fresh"}" title="${esc(m.items[it][S.lang])}${n > 1 ? " ×" + n : ""}${m.items[it].use ? ": " + esc(m.items[it].use[S.lang]) : ""}" style="color:${m.items[it].c}">${icon(it)}${qty(n)}</i>`).join("")}</div>` : "";
      const heart = alive && partner != null ? `<span class="pt" title="${esc(tx("partnerOf", P(partner).name))}">${icon("heart")}${esc(P(partner).name)}</span>` : "";
      const open = openMem === p.id;
      return `<button type="button" class="mem${alive ? "" : " out"}${open ? " open" : ""}" data-mem="${p.id}" aria-expanded="${open}">${av(p, { dead: !alive, al: alive ? a : null })}<span class="nm">${esc(p.name)}${s.p[p.id][18] ? `<em class="nick">${esc(s.p[p.id][18][S.lang])}</em>` : ""}${alive ? `<small class="lv">${esc(tx("lvShort", lv))}</small>` : ""}</span><span class="k">${k ? esc(tx("killsN", k)) : ""}</span>${heart || items || p.traits.length || health || (game.map && alive) ? `<span class="sub">${game.map && alive ? `<span class="zl">${esc(zoneName(s.m.z[p.id]))}</span>` : ""}${health}${traitChips(s.p[p.id][20] || p.traits, "sm")}${heart}${items}</span>` : ""}</button>${open ? `<ul class="memory">${memLines(p)}</ul>` : ""}`;
    }).join("")}</div>`;
  }).join(""));
}
function updateControls() {
  const end = idx >= game.steps.length - 1;
  for (const id of ["next", "auto", "skip", "toEnd"]) $(id).hidden = end;
  $("copy").hidden = $("again").hidden = $("replay").hidden = !end;
  setHTML($("auto"), timer ? `${icon("pause")}<span class="lbl">${esc(tx("pause"))}</span>` : `${icon("play")}<span class="lbl">${esc(tx("auto"))}</span>`);
  $("auto").setAttribute("aria-label", tx(timer ? "pause" : "auto"));
}
function stopAuto() { if (timer) { clearInterval(timer); timer = null; } if (game) updateControls(); }
function toggleAuto() { if (timer) return stopAuto(); advance(); timer = setInterval(advance, 1500); updateControls(); }

function startGame(cast, seed) {
  stopAuto();
  houses = S.houses.slice(); openMem = null;
  // Todos los universos se juegan con mapa.
  const PM = M().mapVariant ? MODES[M().mapVariant] : M();
  const seedIn = seed || parseInt(S.cfg.seed, 10) || undefined;
  const cmap = PM.map && selMap() ? { name: selMap().name, w: selMap().w, h: selMap().h, cells: selMap().cells, beasts: selMap().beasts } : null;
  game = simulate(PM, cast, size(), { ...S.cfg, seed: seedIn, customMap: cmap }, { rel: REL, memText: MEMORY_TEXT, randomTraits, escape: ESCAPE_TEXT, surv: SURVIVAL_TEXT, finale: FINALE, arcs: ARCS, comp: COMP, life: LIFE });
  game.cast = cast; game.bet = named().some((p) => p.name === S.bet) ? S.bet : null;
  idx = -1; $("toast").textContent = "";
  buildMap();
  $("setup").hidden = $("startbar").hidden = true;
  $("play").hidden = $("ctrl").hidden = false;
  window.scrollTo(0, 0);
  document.body.classList.add("playing"); ambient(true);
  advance();
}
function goHome() {
  stopAuto(); game = null;
  document.body.classList.remove("playing"); ambient(false);
  $("play").hidden = $("ctrl").hidden = true;
  $("setup").hidden = $("startbar").hidden = false;
  $("side").classList.remove("open");
  window.scrollTo(0, 0);
}
function storyText() {
  const out = [`Multiverse Simulator — ${GM().name[S.lang]}`];
  if (game.steps.length) { const wst = game.steps[game.steps.length - 1]; if (wst.type === "win") out.push("", chronicle(wst), "", T2("Código de partida: ", "Game code: ") + game.seed); }
  for (const st of game.steps) {
    if (st.type === "phase" || st.type === "recap") out.push("", `## ${st.t[S.lang]}`);
    if (st.type === "recap") out.push(st.ids.length ? st.ids.map((id) => P(id).name).join(", ") : tx("none"));
    if (st.type === "ev") out.push("- " + plain(evText(st.ev)));
    if (st.type === "win") { const w = P(st.w), m = GM(); out.push("", "## " + plain(fillText((game.teams && !game.houses && m.winTeam ? m.winTeam : m.win)[S.lang], { A: w }, (p) => gName(p.g)))); }
  }
  return out.join("\n");
}

/* ================= EVENTOS ================= */
$("modes").addEventListener("click", (e) => {
  const b = e.target.closest("[data-m]"); if (!b) return;
  S.mode = b.dataset.m; document.body.dataset.mode = S.mode; save();
  sfx.phase(); renderModes(); renderSizes(); renderGroups(); renderMapBar();
});
$("sizes").addEventListener("click", (e) => {
  const b = e.target.closest("[data-size]"); if (!b) return;
  S.sizes[S.mode] = +b.dataset.size; save(); sfx.tick(); renderSizes(); renderGroups();
});
$("groups").addEventListener("input", (e) => {
  const n = e.target.dataset.name, h = e.target.dataset.house;
  if (n != null) { S.cast[+n].name = e.target.value; updateCount(); }
  if (h != null) S.houses[+h] = e.target.value.trim();
  save();
});
$("groups").addEventListener("keydown", (e) => {
  const n = e.target.dataset.name;
  if (n == null || e.key !== "Enter") return;
  e.preventDefault();
  const next = $("groups").querySelector(`[data-name="${+n + 1}"]`);
  if (next) next.focus(); else addPerson();
});
$("groups").addEventListener("click", (e) => {
  const del = e.target.closest("[data-del]"), ph = e.target.closest("[data-photo]"), add = e.target.closest("[data-add]"), gb = e.target.closest("[data-gender]");
  if (del) { S.cast.splice(+del.dataset.del, 1); save(); renderGroups(); }
  if (ph) { photoTarget = +ph.dataset.photo; $("photo").click(); }
  if (add) { sfx.tick(); addPerson(); }
  const tb = e.target.closest("[data-traits]"); if (tb) openTraits(+tb.dataset.traits);
  if (gb) {
    const i = +gb.dataset.gender, p = S.cast[i];
    p.gender = GENDERS[(GENDERS.indexOf(p.gender) + 1) % 3]; save(); sfx.tick();
    gb.outerHTML = slotHTML(p, i).match(/<button type="button" class="gbtn[\s\S]*?<\/button>/)[0];
    $("groups").querySelector(`[data-gender="${i}"]`).focus();
  }
});
$("photo").addEventListener("change", async () => {
  const f = $("photo").files[0]; $("photo").value = "";
  if (!f || photoTarget == null) return;
  try { S.cast[photoTarget].img = await loadPhoto(f); save(); renderGroups(); sfx.item(); } catch (e) { /* imagen no válida */ }
});
$("sample").addEventListener("click", () => { S.cast = sampleCast(); save(); renderGroups(); });
$("shuffle").addEventListener("click", () => { S.cast = shuffle(S.cast); save(); sfx.tick(); renderGroups(); });
$("clear").addEventListener("click", () => { S.cast = []; save(); renderGroups(); });
$("pasteAdd").addEventListener("click", () => {
  const list = $("pasteBox").value.split("\n").map((s) => s.trim()).filter(Boolean);
  for (const name of list) if (S.cast.length < MAX) S.cast.push({ name, img: null, gender: "x", traits: [] });
  $("pasteBox").value = ""; $("pasteAdd").closest("details").open = false; save(); renderGroups();
});
$("start").addEventListener("click", () => { if (!problem()) startGame(named()); });
$("mapBar").addEventListener("change", (e) => { if (e.target.id === "mapSel") { S.mapSel = e.target.value; save(); sfx.tick(); renderMapBar(); } });
$("mapBar").addEventListener("click", (e) => {
  if (e.target.closest("#mapNew")) openEditor(null);
  else if (e.target.closest("#mapEdit") && selMap()) openEditor(selMap());
});
initMapEditor({
  lang: () => S.lang, esc, icon, tick: () => sfx.tick(),
  biomes: () => PMv().biomes || {}, bioArt: (b) => BIO_ART[b] || "", places: () => LIFE.PLACES,
  mode: () => PMv().id, houses: () => !!PMv().houses, houseName: (k) => { try { const n = M().groupName ? M().groupName(k, []) : null; return n ? n[S.lang] : T2("Casa ", "House ") + (k + 1); } catch (e) { return T2("Casa ", "House ") + (k + 1); } },
  exists: (id) => mapList().some((m) => m.id === id),
  save: (m) => { const l = mapList(), i = l.findIndex((x) => x.id === m.id); if (i >= 0) l[i] = m; else l.push(m); S.mapSel = m.id; save(); },
  remove: (id) => { S.maps = mapList().filter((m) => m.id !== id); if (S.mapSel === id) S.mapSel = ""; save(); },
  onClose: () => renderMapBar()
});
renderMapBar();
// Apuesta: a quién crees que va a ganar.
function fillBet() { const sel = $("bet"); if (!sel) return; const names = named().map((p) => p.name); if (!names.includes(S.bet)) S.bet = ""; sel.innerHTML = `<option value="">${esc(T2("Sin apuesta", "No bet"))}</option>` + names.map((n) => `<option${n === S.bet ? " selected" : ""}>${esc(n)}</option>`).join(""); }
$("bet").addEventListener("focus", fillBet); $("bet").addEventListener("mousedown", fillBet);
$("bet").addEventListener("change", (e) => { S.bet = e.target.value; save(); });
fillBet();

$("cfgBtn").addEventListener("click", openCfg);
$("cfgClose").addEventListener("click", closeCfg);
$("cfgDone").addEventListener("click", closeCfg);
$("cfg").addEventListener("click", (e) => {
  if (e.target === $("cfg")) return closeCfg();
  const b = e.target.closest("[data-cfg]");
  if (b) { const v = b.dataset.v; S.cfg[b.dataset.cfg] = v === "true" ? true : v === "false" ? false : v; save(); sfx.tick(); renderCfg(); }
  const md = e.target.closest("[data-mod]");
  if (md) { const k = md.dataset.mod, l = S.cfg.mods || (S.cfg.mods = []); if (l.includes(k)) l.splice(l.indexOf(k), 1); else l.push(k); save(); sfx.tick(); renderCfg(); }
  const un = e.target.closest("[data-unlink]");
  if (un) { S.cfg.links.splice(+un.dataset.unlink, 1); save(); renderCfg(); }
  if (e.target.closest("#lkAdd")) {
    const a = $("lkA").value, b2 = $("lkB").value, type = $("lkT").value;
    if (a && b2 && a !== b2) {
      S.cfg.links = S.cfg.links.filter((l) => !((l.a === a && l.b === b2) || (l.a === b2 && l.b === a)));
      S.cfg.links.push({ a, b: b2, type }); save(); sfx.ally(); renderCfg();
    }
  }
});
document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (!$("cfg").hidden) closeCfg(); if (!$("trSheet").hidden) closeTraits(); if (!$("prSheet").hidden) closePresets(); });
$("trSheet").addEventListener("click", (e) => {
  if (e.target === $("trSheet")) return closeTraits();
  const b = e.target.closest("[data-trait]"); if (!b) return;
  const p = S.cast[trTarget], id = b.dataset.trait;
  if (p.traits.includes(id)) p.traits = p.traits.filter((t) => t !== id);
  else { p.traits = p.traits.filter((t) => t !== TRAITS[id].vs && TRAITS[t].vs !== id); p.traits.push(id); if (p.traits.length > 2) p.traits.shift(); }
  save(); sfx.tick(); renderTraitSheet();
});
$("presetBtn").addEventListener("click", openPresets);
$("prClose").addEventListener("click", closePresets);
$("prForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("prName").value.trim() || tx("prDefault", M().name[S.lang], named().length);
  const list = loadPresets(), at = list.findIndex((p) => p.name === name);
  const entry = { name, at: Date.now(), data: snapshotSetup(true) };
  if (at >= 0) list.splice(at, 1);
  list.unshift(entry);
  if (!storePresets(list)) {
    // Sin espacio: se intenta sin fotos antes de rendirse.
    entry.data = snapshotSetup(false);
    if (!storePresets(list)) { $("prMsg").textContent = tx("prFull"); return; }
  }
  $("prMsg").textContent = at >= 0 ? tx("prReplace") : tx("prSaved", name);
  sfx.item(); delArm = null; renderPresets();
});
$("prSheet").addEventListener("click", (e) => {
  if (e.target === $("prSheet")) return closePresets();
  const ld = e.target.closest("[data-pload]"), dl = e.target.closest("[data-pdel]");
  if (ld) {
    const p = loadPresets()[+ld.dataset.pload]; if (!p) return;
    try { applySetup(p.data); sfx.ally(); $("prMsg").textContent = tx("prLoaded", p.name); setTimeout(closePresets, 450); } catch (err) { $("prMsg").textContent = tx("prBad"); }
  }
  if (dl) {
    const i = +dl.dataset.pdel;
    if (delArm !== i) { delArm = i; renderPresets(); return; }
    const list = loadPresets(); list.splice(i, 1); storePresets(list); delArm = null; renderPresets();
  }
});
$("prCopy").addEventListener("click", async () => {
  const code = "MVS1:" + btoa(unescape(encodeURIComponent(JSON.stringify(snapshotSetup(false)))));
  try { await navigator.clipboard.writeText(code); $("prToast").textContent = tx("prCopied"); }
  catch (e) { $("prPaste").value = code; $("prPaste").select(); $("prToast").textContent = tx("copyFail"); }
});
$("prImport").addEventListener("click", () => {
  try {
    const raw = $("prPaste").value.trim().replace(/^MVS1:/, "");
    applySetup(JSON.parse(decodeURIComponent(escape(atob(raw)))));
    $("prPaste").value = ""; sfx.ally(); $("prToast").textContent = tx("prImported"); setTimeout(closePresets, 450);
  } catch (e) { $("prToast").textContent = tx("prBad"); }
});
$("trRandomBtn").addEventListener("click", () => { S.cast[trTarget].traits = []; save(); closeTraits(); });
$("trDone").addEventListener("click", closeTraits);
$("trClose").addEventListener("click", closeTraits);

$("next").addEventListener("click", () => { stopAuto(); advance(); });
const touch = matchMedia("(hover: none)").matches;
$("feed").addEventListener("click", (e) => { if (touch && e.target.closest(".av")) return; if (!e.target.closest("button,a,table") && idx < game.steps.length - 1) { stopAuto(); advance(); } });
// En pantallas táctiles no hay cursor: al tocar un icono se muestra el nombre un momento.
let tipT = null;
document.addEventListener("click", (e) => {
  if (!touch) return;
  if (e.target.closest("#mapBox svg")) return;
  const el = e.target.closest(".av[title], .inv i[title], .trc[title]");
  if (!el) return;
  const name = el.getAttribute("title") || el.querySelector("title")?.textContent;
  if (!name) return;
  const r = el.getBoundingClientRect(), t = $("tip");
  t.textContent = name; t.hidden = false;
  t.style.left = Math.min(window.innerWidth - 12, Math.max(12, r.left + r.width / 2)) + "px";
  t.style.top = Math.max(8, r.top - 8) + "px";
  clearTimeout(tipT); tipT = setTimeout(() => { t.hidden = true; }, 1600);
}, true);
$("auto").addEventListener("click", toggleAuto);
$("skip").addEventListener("click", () => { stopAuto(); skipPhase(); sfx.phase(); });
$("toEnd").addEventListener("click", () => { stopAuto(); jumpTo(game.steps.length - 1); });
$("again").addEventListener("click", () => startGame(game.P.map((p) => ({ name: p.name, img: p.img, gender: p.gender, traits: p.traits0 || p.traits }))));
$("replay").addEventListener("click", () => startGame(game.cast, game.seed));
$("cfgBody").addEventListener("input", (e) => { if (e.target.id === "cfgSeed") { S.cfg.seed = e.target.value.replace(/\D/g, "").slice(0, 10); save(); } });
$("restart").addEventListener("click", goHome);
$("home").addEventListener("click", goHome);
$("rosterBtn").addEventListener("click", () => $("side").classList.toggle("open"));
$("sideClose").addEventListener("click", () => $("side").classList.remove("open"));
$("side").addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; renderSide(false); }
  if (e.target.closest("[data-hidedead]")) { S.hideDead = !S.hideDead; save(); renderSide(false); return; }
  const m = e.target.closest("[data-mem]"); if (m) { const id = +m.dataset.mem; openMem = openMem === id ? null : id; renderSide(false); }
});
$("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(storyText()); $("toast").textContent = tx("copied"); }
  catch (e) { $("toast").textContent = tx("copyFail"); }
});
$("snd").addEventListener("click", () => { S.sound = !S.sound; setMuted(!S.sound); save(); setSoundBtn(); sfx.tick(); if (S.sound && game) ambient(true); });
document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => { S.lang = b.dataset.lang; save(); applyLang(); }));
document.addEventListener("keydown", (e) => {
  if (!game || $("play").hidden) return;
  if (e.target.closest("input,textarea,button,select")) return;
  if (e.key === " " || e.key === "ArrowRight") { e.preventDefault(); stopAuto(); advance(); }
});

document.body.dataset.mode = S.mode;
applyLang();
// Anuncios y botón de privacidad: solo si AdSense está configurado en js/ads.js.
initAds(tx("adLabel"));
if (adsOn()) { $("privacyChoices").hidden = false; $("privacyChoices").addEventListener("click", openPrivacyChoices); }
window.__mvs = { simulate, MODES, REL, MEMORY_TEXT, randomTraits, ESCAPE_TEXT, SURVIVAL_TEXT, FINALE, ARCS, COMP, LIFE };

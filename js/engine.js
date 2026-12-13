// Motor de simulación. No toca el DOM: recibe un reparto y unos ajustes y
// devuelve una lista de pasos (fase, evento, recuento de caídos, ganador) con
// una foto del estado después de cada paso, para reproducirlos uno a uno.
//
// Cada participante tiene: inventario, alianza, nivel de habilidad (1-10),
// afinidad con cada uno de los demás (-100 a 100), pareja y memoria.
// En los universos con casas (M.houses), cada casa tiene ejército, riqueza y
// diplomacia, y entre casas puede haber guerra, alianza o nada.

export const L = (es, en) => ({ es, en });
// Plantilla de evento. Opciones: ver README.
export const T = (ph, n, es, en, o = {}) => ({
  ph, n, es, en,
  k: o.k || [], by: o.by || [],
  get: o.get ? [].concat(o.get) : [], need: o.need || null, use: !!o.use,
  al: o.al || null, ally: !!o.ally, same: !!o.same, diff: !!o.diff, steal: !!o.steal, hurt: !!o.hurt,
  xp: o.xp || [], w: o.w || 1,
  // coherencia: side = pares de actores que deben ser del mismo bando (o true = todos)
  side: o.side === true ? "all" : o.side || null, wound: o.wound || [], heal: o.heal || [], needWound: !!o.needWound, eat: o.eat || [], drink: o.drink || [], bio: o.bio || null, req: o.req || null, fx: o.fx || null, contest: o.contest || null, pref: o.pref || null, kind: o.kind || null,
  // apocalipsis zombi: el cadáver queda destruido y no se levantará
  noRise: !!o.noRise
});

export const DEFAULT_CFG = { narrator: "random", mods: [], map: true, mood: true, despair: true, survival: true, traits: true, rel: true, romance: "free", drama: "mid", memory: true, lethal: "low", start: "group", links: [] };
export const MAX_LV = 10;
const MAX_INV = 6;
// Agua y comida se acumulan (hasta 4 de cada); el resto de objetos, uno de cada.
export const STACK = { water: 4, food: 4 };
const ri = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[ri(a.length)];
const clamp = (v, lo = -100, hi = 100) => Math.max(lo, Math.min(hi, v));
export const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const weighted = (list, mul = () => 1) => list.map((t) => [t, (t.w || 1) * mul(t)]).filter((x) => x[1] > 0).map(([t, w]) => [t, Math.random() ** (1 / w)]).sort((x, y) => y[1] - x[1]).map((x) => x[0]);

// ---- Coherencia: en qué terreno y con qué tiempo tiene sentido un texto ----
// Se deduce de las palabras del propio texto (en español), una sola vez por texto.
const CTX_BIO = [
  [/\blago|laguna|embalse|orilla del agua|estanque/, ["lake", "swamp"]],
  [/pantano|ciénaga|fango|lodazal|cocodrilo|caimán|sanguijuela/, ["swamp", "lake"]],
  [/\brío\b|\brio\b|arroyo|riachuelo|cascada|la corriente|río abajo|vadea/, ["lake", "swamp", "forest", "meadow", "mountain"]],
  [/\bcueva|caverna|gruta|estalactita/, ["caves", "mountain"]],
  [/barranco|precipicio|acantilado|\bcumbre|\bcima\b|ladera|despeña|avalancha|desprendimiento|cornisa|desfiladero/, ["mountain", "caves", "ruins"]],
  [/\bduna|desierto|cactus|escorpi|oasis|arena ardiente|arenas movedizas/, ["desert"]],
  [/árbol|\barbol|\bramas?\b|tronco|bosque|maleza|arbustos|hojarasca|\bcopa de|bellotas|setas|piñas/, ["forest", "meadow", "swamp", "mountain", "suburb"]],
  [/edificio|tejado|azotea|supermercado|farmacia|\bcoches?\b|\bcalles?\b|\bportal\b|ascensor|apartamento|gasolinera|centro comercial|aparcamiento|escaparate|semáforo/, ["city", "suburb", "ruins"]],
  [/\bruinas?\b|muro derruido|escombros|columnas rotas/, ["ruins", "city", "suburb", "desert"]],
  [/pradera|hierba alta|campo abierto|trigal|amapolas/, ["meadow", "suburb"]]
];
const CTX_WX = [
  [/lluvia(?! de meteoritos| de flechas| de piedras| de ceniza| de legendarios)|llueve|lloviendo|chaparrón|aguacero|empapad|gotas de agua/, ["rain", "storm"]],
  [/\bnieve|nevad|escarcha|ventisca|bola de nieve|muñeco de nieve/, ["snow"]],
  [/\bhelad|congela/, ["snow", "wind", "moon"]],
  [/niebla|bruma/, ["fog"]],
  [/\bcalor\b|abrasador|sol de mediodía|insolación|bochorno|sol que derrite/, ["heat", "sun"]],
  [/luna llena/, ["moon"]],
  [/\bal sol\b|tomar el sol|bajo el sol|soleado|día despejado/, ["sun", "heat", "wind"]],
  [/ráfaga|vendaval|el viento (arranca|tira|empuja|se lleva)/, ["wind", "storm"]],
  [/truenos?\b|relámpago/, ["storm"]]
];
const CTX_WX_BAN = [[/estrellas|cielo despejado|cielo estrellado/, ["rain", "storm", "fog", "snow"]]];
const ctxCache = new WeakMap();
export function textCtx(t) {
  if (!t || typeof t !== "object") return {};
  let c = ctxCache.get(t); if (c) return c;
  const es = String(t.es || "").toLowerCase();
  c = {};
  for (const [re, b] of CTX_BIO) if (re.test(es)) { c.bio = c.bio ? c.bio.filter((x) => b.includes(x)).concat([]) : b.slice(); if (!c.bio.length) c.bio = b.slice(); break; }
  for (const [re, w] of CTX_WX) if (re.test(es)) { c.wx = w; break; }
  for (const [re, w] of CTX_WX_BAN) if (re.test(es)) c.ban = w;
  ctxCache.set(t, c); return c;
}

// Mapa personalizado: cuadrícula hecha a mano en el editor.
// data = { name, w, h, cells: [{ b: bioma, v?: vacía, n?: nombre, sp?: lugar especial, c?: comunidad, s?: salida,
//   home?: casa (1..), e?: fin de la tormenta, l?: guarida de la bestia, r?: riqueza (0.4 | 1 | 1.7), d?: peligro }] }
const BIO_FALLBACK = { city: "ruins", suburb: "meadow" };
export function buildCustomMap(data, M) {
  const B = M.biomes || {}, first = Object.keys(B)[0] || "meadow";
  const fix = (b) => (B[b] ? b : B[BIO_FALLBACK[b]] ? BIO_FALLBACK[b] : first);
  const zones = [], count = {};
  for (let y = 0; y < data.h; y++) for (let x = 0; x < data.w; x++) {
    const c = data.cells[y * data.w + x] || {};
    if (c.v) continue;
    const bio = fix(c.b), k = (count[bio] = (count[bio] || 0) + 1);
    const bn = B[bio] ? B[bio].n : L(bio, bio);
    const name = c.n && String(c.n).trim() ? L(String(c.n).trim().slice(0, 24), String(c.n).trim().slice(0, 24)) : L(`${bn.es} ${k}`, `${bn.en} ${k}`);
    const z = { x, y, bio, name };
    if (c.sp) z.special = { k: c.sp, used: false };
    if (c.c) z.comm = true;
    if (c.s) z.spawn = true;
    if (c.home) z.home = c.home;
    if (c.e) z.stormEnd = true;
    if (c.l) z.lair = true;
    if (c.r) z.rich = c.r;
    if (c.d) z.danger = true;
    zones.push(z);
  }
  if (!zones.length) zones.push({ x: 0, y: 0, bio: first, name: L("Centro", "Center") });
  const adj = zones.map((z) => zones.map((o, i) => [o, i]).filter(([o]) => Math.abs(o.x - z.x) + Math.abs(o.y - z.y) === 1).map(([, i]) => i));
  // Islas: cada grupo de casillas separado se une por un paso al grupo principal, para que nadie quede aislado.
  for (;;) {
    const seen = new Set([0]), st = [0];
    while (st.length) { const i = st.pop(); for (const j of adj[i]) if (!seen.has(j)) { seen.add(j); st.push(j); } }
    if (seen.size === zones.length) break;
    let best = null;
    for (const i of seen) for (let j = 0; j < zones.length; j++) if (!seen.has(j)) { const d = Math.abs(zones[i].x - zones[j].x) + Math.abs(zones[i].y - zones[j].y); if (!best || d < best[2]) best = [i, j, d]; }
    adj[best[0]].push(best[1]); adj[best[1]].push(best[0]);
  }
  return { w: data.w, h: data.h, zones, adj, custom: true, name: data.name || "", beasts: data.beasts };
}

// Semilla: la misma semilla, el mismo reparto y los mismos ajustes dan exactamente la misma partida.
export function seededRandom(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function simulate(M, cast, size, cfgIn = {}, extra = {}) {
  const seed = cfgIn.seed ? cfgIn.seed >>> 0 : Math.floor(Math.random() * 4294967295);
  const orig = Math.random; Math.random = seededRandom(seed);
  try { const g = simulateCore(M, cast, size, cfgIn, extra); g.seed = seed; return g; } finally { Math.random = orig; }
}
function simulateCore(M, cast, size, cfgIn = {}, extra = {}) {
  const cfg = { ...DEFAULT_CFG, ...cfgIn };
  const REL = extra.rel || [], MT = extra.memText || {}, ESC = extra.escape || null;
  const n = cast.length;
  const P = cast.map((c, i) => ({ id: i, name: c.name, img: c.img || null, gender: c.gender || "x", g: Math.floor(i / size), alive: true, kills: 0, lv: 1 + ri(3), mood: 55 + ri(21), wounds: 0, woundAge: 0, hunger: 0, thirst: 0, warned: {}, traits: cfg.traits ? (c.traits && c.traits.length ? c.traits.slice(0, 2) : extra.randomTraits ? extra.randomTraits() : []) : [], inv: [], al: null, partner: null, mem: [], fell: null }));
  const R = Array.from({ length: n }, () => new Array(n).fill(0));
  // Animales, estrategias y objetos legendarios (si el universo los trae).
  const CO = extra.comp || null;
  const PETS = CO ? Object.fromEntries(Object.entries(CO.PETS).filter(([, v]) => v.modes.includes(M.id))) : {};
  for (const p of P) { p.strat = CO ? CO.pickStrat(p.traits) : null; p.plan = p.strat; p.pet = null; }
  let curPh = null; // fase en curso (la visión nocturna solo ayuda de noche)
  // rasgo: ¿tiene p este rasgo?
  const has = (p, t) => p.traits.includes(t);
  const fam = new Set();
  const pk = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const steps = [], order = [];
  const alls = new Map();
  let nextAl = 0, cur = null; // cur = evento en construcción

  // ---- casas ----
  const nG = Math.max(...P.map((p) => p.g)) + 1;
  // Equipos: en Casas siempre; en la Arena, cuando los distritos tienen más de un tributo.
  const TEAMS = !!M.houses || (!!M.teams && size > 1);
  const H = Array.from({ length: nG }, () => ({ army: 30 + ri(41), wealth: 30 + ri(41), diplo: 30 + ri(41) }));
  const HS = new Map(); // "g1-g2" → "war" | "ally"
  // Las casas empiezan en paz: las guerras y alianzas surgen durante la partida.

  // ---- mapa (modo experimental) ----
  // Zonas con bioma, tormenta que se cierra y bases. Solo interactúa quien está en la misma zona.
  const MAP = M.map ? (cfg.customMap ? buildCustomMap(cfg.customMap, M) : M.genMap(n)) : null;
  const CUSTOM = !!(MAP && MAP.custom);
  const zc = (z) => ({ x: MAP.zones[z].x * 100 + 50, y: MAP.zones[z].y * 100 + 50 });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let storm = null;
  const bases = [];
  // Historias que duran varios días (enfermedades, celos, rivalidades…): ver js/modes/arcs.js.
  const ARCS = extra.arcs || {};
  const arcs = [];
  // Guerra de casas en el mapa: dueño de cada zona (número de casa, o -1 si no tiene señor).
  const terr = [];
  // Apocalipsis zombi: caminantes en el mapa (los nuevos y los que fueron participantes).
  const walkers = [];
  let nextW = 0;
  const wHere = (z) => walkers.filter((w) => w.alive && w.z === z);
  let nextBase = 0;
  if (MAP) {
    MAP.zones.forEach((_, i) => { terr[i] = -1; });
    const endZ = CUSTOM ? MAP.zones.findIndex((zz) => zz.stormEnd) : -1;
    const c = zc(endZ >= 0 ? endZ : ri(MAP.zones.length));
    const r0 = Math.max(...MAP.zones.map((_, z) => dist(zc(z), c))) + 60;
    storm = { cx: c.x, cy: c.y, r: r0, r0 };
    // Se cae en paracaídas: cada equipo (o cada persona sola) en una zona al azar.
    const spot = new Map(), used = new Set();
    for (const p of P) {
      const key = (size > 1 && M.teams) || M.houses ? "g" + p.g : "p" + p.id;
      if (!spot.has(key)) {
        // Cada casa (o equipo) empieza en una zona distinta mientras haya sitio.
        // Mapa personalizado: castillo propio de la casa, o una de las salidas marcadas.
        const home = CUSTOM && M.houses ? MAP.zones.findIndex((zz) => zz.home === p.g + 1) : -1;
        const spawns = CUSTOM ? MAP.zones.map((_, i) => i).filter((i) => MAP.zones[i].spawn) : [];
        // Si hay menos salidas que grupos, también se usan las zonas de alrededor de cada salida.
        const groups = new Set(P.map((q) => ((size > 1 && M.teams) || M.houses ? "g" + q.g : "p" + q.id))).size;
        const near = spawns.length && spawns.length < groups ? [...new Set(spawns.flatMap((i) => MAP.adj[i]))].filter((i) => !spawns.includes(i) && MAP.zones[i].bio !== "lake") : [];
        const pool0 = spawns.length ? (used.size < spawns.length || !near.length ? spawns : near) : MAP.zones.map((_, i) => i).filter((i) => MAP.zones[i].bio !== "lake");
        const free = pool0.filter((i) => !used.has(i));
        const z = home >= 0 ? home : free.length ? free[ri(free.length)] : pool0.length ? pool0[ri(pool0.length)] : ri(MAP.zones.length);
        used.add(z); spot.set(key, z);
      }
      p.z = spot.get(key);
    }
    // En la guerra de casas, cada casa tiene su castillo.
    if (M.castles) for (let g = 0; g < nG; g++) {
      const ms = P.filter((p) => p.g === g);
      if (ms.length) bases.push({ id: nextBase++, z: ms[0].z, members: ms.map((p) => p.id), alive: true, color: g, castle: true });
    }
    // Territorios: cada casa empieza con las tierras que rodean su castillo; algunas quedan sin señor.
    if (M.territory) {
      const front = bases.filter((b) => b.castle).map((b) => { terr[b.z] = b.color; return [b.color, [b.z]]; });
      const limit = Math.round(MAP.zones.length * 0.7);
      let owned = front.length, grew = true;
      while (grew && owned < limit) {
        grew = false;
        for (const [g, list] of shuffle(front)) {
          const opts = list.flatMap((z) => MAP.adj[z]).filter((z) => terr[z] === -1);
          if (!opts.length || owned >= limit) continue;
          const z = opts[ri(opts.length)]; terr[z] = g; list.push(z); owned++; grew = true;
        }
      }
    }
  }
  const inStorm = (z, margin = 0) => dist(zc(z), { x: storm.cx, y: storm.cy }) <= storm.r - margin;

  // ---- relaciones iniciales ----
  if (cfg.rel) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) {
    if (cfg.start === "group" && P[i].g === P[j].g) R[i][j] = 25;
    if (cfg.start === "random") R[i][j] = ri(51) - 25;
    if (M.houses && P[i].g !== P[j].g) { const s = HS.get(pk(P[i].g, P[j].g)); if (s === "war") R[i][j] -= 20; if (s === "ally") R[i][j] += 15; }
    if (has(P[j], "charismatic")) R[i][j] += 10; // rasgo
    if (TEAMS && !M.houses && P[i].g === P[j].g) R[i][j] = Math.max(R[i][j], 40); // compañeros de distrito
  }
  if (cfg.rel) for (const l of cfg.links || []) {
    const a = P.find((p) => p.name === l.a), b = P.find((p) => p.name === l.b);
    if (!a || !b || a === b) continue;
    const v = { couple: 80, friends: 70, family: 60, rivals: -70 }[l.type] ?? 0;
    R[a.id][b.id] = R[b.id][a.id] = v;
    if (l.type === "couple") { if (a.partner != null) P[a.partner].partner = null; if (b.partner != null) P[b.partner].partner = null; a.partner = b.id; b.partner = a.id; }
    if (l.type === "family") fam.add(pk(a.id, b.id));
  }

  const lethalMul = { low: 0.7, normal: 1, high: 1.35 }[cfg.lethal] || 1;
  const dramaP = cfg.rel ? ({ low: 0.14, mid: 0.3, high: 0.48 }[cfg.drama] || 0.3) : 0;
  const relPool = REL.filter((t) => cfg.romance !== "off" || !t.love);

  // ---- estado de ánimo (0 = desesperación, 100 = euforia) ----
  // El ánimo solo cae por perder a alguien (muerte, ruptura, traición de un amigo) o por la soledad.
  const MOOD_MEM = { cheated: -28, crush: 4, affair: 10, betrayed: -25, saved: 12, love: 15, rejected: -15, breakup: -22, sacrificed: -10, avenged: 15, mourned: 6 };
  function moodBy(p, d) {
    if (!cfg.mood || !d || !p.alive) return;
    if (d < 0 && (p.traits.includes("kind") || p.traits.includes("romantic"))) d *= 1.2;
    if (d < 0 && p.traits.includes("aggressive")) d *= 0.8;
    const old = p.mood; p.mood = Math.max(0, Math.min(100, p.mood + d));
    if (cur && Math.abs(p.mood - old) >= 15) cur.mood.push([p.id, Math.round(p.mood - old)]);
  }

  // ---- contexto que usan las plantillas con req()/fx() ----
  const X = {
    rel: (a, b) => R[a.id][b.id],
    avg: (a, b) => (R[a.id][b.id] + R[b.id][a.id]) / 2,
    // rasgo: amable y carismático multiplican el cariño; rencoroso, el odio
    add: (a, b, v) => {
      if (v > 0) { if (has(a, "kind")) v *= 1.5; if (has(b, "charismatic")) v *= 1.4; if (has(a, "vengeful")) v *= 0.8; }
      else { if (has(a, "vengeful")) v *= 1.5; if (has(a, "kind")) v *= 0.7; if (has(a, "aggressive")) v *= 1.2; }
      R[a.id][b.id] = clamp(R[a.id][b.id] + v);
    },
    has,
    set: (a, b, v) => { R[a.id][b.id] = clamp(v); },
    both: (a, b, v) => { X.add(a, b, v); X.add(b, a, v); },
    mem: (p, t, o = {}) => { if (t === "affair" && extra.life && p.secrets) p.secrets.push({ t: "cheat", v: o.b ? o.b.id : null }); if (cfg.rel) p.mem.push({ t, b: o.b ? o.b.id : null, x: o.x != null ? o.x : null, at: steps.length, done: false }); moodBy(p, MOOD_MEM[t] || 0); },
    memHas: (p, t, q) => p.mem.some((m) => m.t === t && m.b === q.id),
    fam: (a, b) => fam.has(pk(a.id, b.id)),
    compat: (a, b) => cfg.rel && cfg.romance !== "off" && !X.fam(a, b) && (cfg.romance === "free" || (a.gender !== b.gender && a.gender !== "x" && b.gender !== "x")),
    single: (p) => p.partner == null,
    partners: (a, b) => a.partner === b.id,
    couple: (a, b) => { a.partner = b.id; b.partner = a.id; R[a.id][b.id] = Math.max(R[a.id][b.id], 75); R[b.id][a.id] = Math.max(R[b.id][a.id], 75); },
    split: (a, b) => { a.partner = null; b.partner = null; },
    // habilidad
    lv: (p, d = 1, fromKill = false) => { const old = p.lv; if (d > 0) moodBy(p, 3); if (d > 0 && !fromKill && has(p, "wise")) d *= 2; p.lv = clamp(p.lv + d, 1, MAX_LV); if (cur && p.lv !== old) cur.lv.push([p.id, p.lv]); },
    // casas
    H: (p) => H[p.g],
    hs: (a, b) => (a.g === b.g ? "same" : HS.get(pk(a.g, b.g)) || "none"),
    setHs: (a, b, s) => {
      if (a.g === b.g) return;
      if (s === "none") HS.delete(pk(a.g, b.g)); else HS.set(pk(a.g, b.g), s);
      if (cur) cur.house.push([s, a.g, b.g]);
      if (cfg.rel) for (const p of P) for (const q of P) if (p.g === a.g && q.g === b.g) { const d = s === "war" ? -20 : s === "ally" ? 15 : 5; X.both(p, q, d); }
    },
    stat: (p, k, d) => { const h = H[p.g]; const v = clamp(h[k] + d, 0, 100); if (v !== h[k] && cur) cur.stat.push([p.g, k, v - h[k]]); h[k] = v; },
    houseOf: (p) => p.g,
    warCount: (p) => [...HS].filter(([k, s]) => s === "war" && k.split("-").map(Number).includes(p.g)).length
  };
  const status = (a, b) => {
    if (a.partner === b.id) return "couple";
    const x = R[a.id][b.id], y = R[b.id][a.id];
    if (Math.min(x, y) <= -50) return "enemy";
    if ((x + y) / 2 >= 50 && Math.min(x, y) >= 30) return "friend";
    return null;
  };

  const alive = () => P.filter((p) => p.alive);
  const aliveHouses = () => [...new Set(alive().map((p) => p.g))];
  const over = () => (M.over ? M.over(alive()) : TEAMS ? new Set(alive().map((p) => p.g)).size <= 1 : alive().length <= 1);
  const relSnap = () => {
    if (!cfg.rel) return [];
    const out = [], al = alive();
    for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) {
      const s = status(al[i], al[j]);
      if (s) out.push([al[i].id, al[j].id, s, Math.round((R[al[i].id][al[j].id] + R[al[j].id][al[i].id]) / 2)]);
    }
    return out;
  };
  const snap = () => ({
    p: P.map((p) => [p.alive ? 1 : 0, p.kills, p.al, p.inv.slice(), p.partner, p.lv, p.wounds, Math.floor(p.hunger), Math.floor(p.thirst), cond(p), Math.round(p.mood), p.bitten || 0, !p.alive && walkers.some((w) => w.alive && w.of === p.id) ? 1 : 0, p.immune ? 1 : 0, p.ill || 0, arcs.filter((a) => !a.done && a.ids[0] === p.id && ARCS[a.type].tag).map((a) => a.type), p.pet ? [p.pet.t, p.pet.n] : 0, p.strat ? [p.strat, p.plan] : 0, p.nick || 0, p.goal ? [p.goal.t, p.goal.x != null ? P[p.goal.x].name : "", p.goalDone ? 1 : 0] : 0, LF ? p.traits.slice() : 0]),
    r: relSnap(),
    h: M.houses ? H.map((h) => [h.army, h.wealth, h.diplo]) : null,
    m: MAP ? { z: P.map((p) => p.z), b: bases.map((b) => [b.id, b.z, b.members.slice(), b.alive ? 1 : 0, b.color, b.castle ? 1 : 0]), w: walkers.filter((w) => w.alive).map((w) => [w.z, w.of == null ? -1 : w.of]), t: M.territory ? terr.slice() : null, st: M.noStorm ? null : [Math.round(storm.cx), Math.round(storm.cy), Math.round(storm.r), Math.round(Math.max(70, storm.r - storm.r0 * 0.075))] } : null,
    tr: LF ? [...tribes].filter(([id]) => alls.has(id)).map(([id, n]) => [id, n, leaders.get(id) ?? null]) : null,
    bt: LF && beast && beast.alive && beast.seen ? [beast.z, beast.name || beast.t] : null,
    hs: TEAMS ? [...HS].map(([k, s]) => [...k.split("-").map(Number), s]).filter(([a, b]) => aliveHouses().includes(a) && aliveHouses().includes(b)) : null
  });
  // Las parejas funcionan como aliados: comparten, se defienden y se mueven juntas.
  const allied = (a, b) => (a.al != null && a.al === b.al) || a.partner === b.id;
  // Estado físico de 0 (bien) a ~6 (crítico): heridas, hambre y sed suman.
  function cond(p) { return Math.round((p.wounds * 1.2 + Math.max(0, p.hunger - 2) * 0.7 + Math.max(0, p.thirst - 2) * 1 + (p.ill ? 1 + (p.illStage || 0) * 0.5 : 0)) * 10) / 10; }
  // Mismo bando: aliados, o en casas, misma casa o casas aliadas.
  const sameSide = (a, b) => allied(a, b) || (TEAMS && (a.g === b.g || HS.get(pk(a.g, b.g)) === "ally"));
  // ¿Pueden enfrentarse a muerte sin que sea una traición?
  const canFight = (a, b) => !sameSide(a, b) && a.partner !== b.id && !(LF && truced(a, b));
  // Bases: pertenecen a quien la levantó y a su bando.
  const baseOwner = (b, p) => b.members.includes(p.id) || b.members.some((id) => P[id].alive && sameSide(P[id], p));
  const baseHere = (p) => MAP && bases.find((b) => b.alive && b.z === p.z && baseOwner(b, p));
  const enemyBaseHere = (a, b) => MAP && bases.find((x) => x.alive && x.z === a.z && baseOwner(x, b) && !baseOwner(x, a));
  const landsOf = (g) => terr.reduce((n, o) => n + (o === g ? 1 : 0), 0);
  const setOwner = (z, g) => { if (terr[z] === g) return false; const was = terr[z]; terr[z] = g; if (cur) cur.land = [z, g, was]; return true; };
  // Zona fronteriza de la casa a que linda con la casa b (o con cualquiera si b es null).
  const border = (ga, gb) => terr.map((o, z) => z).filter((z) => terr[z] === ga && !bases.some((x) => x.castle && x.alive && x.z === z) && MAP.adj[z].some((n) => (gb == null ? terr[n] !== ga : terr[n] === gb)));
  Object.assign(X, {
    // Empieza una historia larga con estas personas (la primera es la protagonista).
    startArc: (type, ps, data = {}) => {
      if (!ARCS[type] || !ps[0] || arcs.some((a) => !a.done && a.type === type && a.ids[0] === ps[0].id)) return false;
      if (ARCS[type].modes && !ARCS[type].modes.includes(M.id)) return false;
      arcs.push({ type, ids: ps.map((p) => p.id), step: 0, wait: 1 + ri(2), data });
      if (ARCS[type].onStart) ARCS[type].onStart(ps, data);
      return true;
    },
    inArc: (p, type) => arcs.some((a) => !a.done && a.type === type && a.ids.includes(p.id)),
    ill: (p) => !!p.ill,
    lands: (p) => (M.territory ? landsOf(p.g) : 0),
    ownsHere: (p) => M.territory && terr[p.z] === p.g,
    landHere: (p) => (M.territory ? terr[p.z] : -1),
    neutralHere: (p) => M.territory && terr[p.z] === -1,
    enemyLandHere: (p) => M.territory && terr[p.z] >= 0 && terr[p.z] !== p.g && HS.get(pk(p.g, terr[p.z])) === "war",
    claim: (p) => M.territory && setOwner(p.z, p.g),
    loseLand: (p) => { if (!M.territory) return false; const zs = border(p.g, null); if (!zs.length) return false; const z = zs[ri(zs.length)]; setOwner(z, -1); if (cur) cur.z = z; return true; },
    // a cede a b una tierra fronteriza (venta, dote, tratado).
    cede: (a, b) => { if (!M.territory) return false; const zs = border(a.g, b.g).concat(border(a.g, null)); if (!zs.length) return false; const z = zs[ri(zs.length)]; setOwner(z, b.g); if (cur) cur.z = z; return true; },
    // Caminantes en la zona de p; abatir caminantes; morder.
    walkers: (p) => (MAP ? wHere(p.z).length : 0),
    killWalkers: (p, n = 1) => { let c = 0; for (const w of walkers) if (w.alive && w.z === p.z && c < n) { w.alive = false; c++; } if (cur && c) cur.wk = (cur.wk || 0) + c; },
    spawnWalkers: (p, n = 1) => { for (let i = 0; i < n; i++) walkers.push({ id: nextW++, z: p.z, of: null, alive: true }); },
    community: (p) => !!(MAP && MAP.zones[p.z].comm),
    immune: (p) => !!p.immune,
    // Quemar los cadáveres de la zona: ya no se levantarán.
    burnCorpses: (p) => { let c = 0; for (const v of P) if (!v.alive && v.rise && !v.risen && v.deathZ === p.z) { v.rise = false; c++; } return c; },
    corpsesHere: (p) => P.some((v) => !v.alive && v.rise && !v.risen && v.deathZ === p.z),
    bite: (p) => { if (p.immune) return; if (!p.bitten) { p.bitten = 1; if (cur) (cur.bite = cur.bite || []).push(p.id); } },
    bitten: (p) => !!p.bitten,
    map: !!MAP, zone: (p) => p.z, bio: (p) => (MAP ? MAP.zones[p.z].bio : null),
    hasBase: (p) => !!baseHere(p), enemyBase: (a, b) => !!enemyBaseHere(a, b),
    orphanBase: (p) => MAP && bases.some((b) => b.alive && b.z === p.z && !b.members.some((id) => P[id].alive)),
    buildBase: (list) => { const b = { id: nextBase++, z: list[0].z, members: list.map((p) => p.id), alive: true, color: list[0].g }; bases.push(b); if (cur) cur.base = ["up", b.id]; return b; },
    razeBase: (a, b) => { const x = enemyBaseHere(a, b); if (x) { x.alive = false; if (cur) cur.base = ["down", x.id]; if (M.territory && x.castle && a.g !== b.g) setOwner(x.z, a.g); } },
    rivalBase: (p) => MAP && bases.some((b) => b.alive && b.z === p.z && b.members.some((id) => P[id].alive) && !baseOwner(b, p)),
    razeRival: (p) => { const x = bases.find((b) => b.alive && b.z === p.z && b.members.some((id) => P[id].alive) && !baseOwner(b, p)); if (x) { x.alive = false; if (cur) cur.base = ["down", x.id]; } },
    razeOrphan: (p) => { const x = bases.find((b) => b.alive && b.z === p.z && !b.members.some((id) => P[id].alive)); if (x) { x.alive = false; if (cur) cur.base = ["down", x.id]; } }
  });
  // Objetos y público: quién lleva qué y cuánta gente hay alrededor.
  Object.assign(X, {
    item: (p, i) => p.inv.includes(i),
    use: (p, i) => { const k = p.inv.indexOf(i); if (k >= 0) p.inv.splice(k, 1); if (cur && !cur.used.includes(i)) cur.used.push(i); },
    shows: (i) => { if (cur && !cur.used.includes(i)) cur.used.push(i); },
    give: (p, i) => { const ok = give(p, i); if (ok && cur) cur.got.push(i); return ok; },
    take: (from, to, i) => { const k = from.inv.indexOf(i); if (k < 0) return false; from.inv.splice(k, 1); const ok = give(to, i); if (ok && cur) cur.stolen.push(i); return ok; },
    crowd: (p) => alive().filter((q) => q !== p && (!MAP || q.z === p.z)).length,
    setWounds: (p, d) => { p.wounds = Math.max(0, Math.min(3, p.wounds + d)); p.woundAge = 0; }
  });
  Object.assign(X, { teams: TEAMS, allied, sameSide, wounded: (p) => p.wounds > 0, inAlliance: (p) => p.al != null });

  const leave = (p) => {
    if (p.al == null) return;
    const id = p.al, set = alls.get(id);
    set.delete(p.id); p.al = null;
    if (set.size < 2) { for (const o of set) P[o].al = null; alls.delete(id); }
  };
  const join = (group) => {
    let id = group.find((p) => p.al != null)?.al;
    if (id == null) { id = nextAl++; alls.set(id, new Set()); }
    for (const p of group) if (p.al !== id) { leave(p); if (!alls.has(id)) alls.set(id, new Set()); alls.get(id).add(p.id); p.al = id; }
    if (cfg.rel) for (const a of group) for (const b of group) if (a !== b) X.add(a, b, 15);
    return id;
  };
  const give = (p, item) => {
    const n = p.inv.filter((i) => i === item).length, kinds = new Set(p.inv).size;
    if (n ? n < (STACK[item] || 1) : kinds < MAX_INV) { p.inv.push(item); return true; }
    return false;
  };

  // Probabilidad de encontrar [agua, comida] cada fase según el terreno.
const FORAGE = { city: [0.35, 0.4], suburb: [0.5, 0.45], lake: [0.85, 0.4], swamp: [0.65, 0.3], forest: [0.5, 0.5], meadow: [0.4, 0.45], mountain: [0.4, 0.15], desert: [0.1, 0.08], caves: [0.45, 0.15], ruins: [0.3, 0.3] };
// Una muerte deja huella en quien quería a la víctima, sube el nivel de quien mata y debilita su casa.
  function kill(v, killer, ph, ev, dead) {
    const wasAl = v.al;
    leave(v); v.al = wasAl; // se recuerda su alianza un momento para quien la llore
    v.alive = false; v.fell = ph.t; v.deathZ = v.z;
    if (M.zombies) v.rise = !(ev && ev.noRise) && Math.random() < (ev && ev.byWalker ? 0.95 : 0.6);
    ev.k.push(v.id); dead.push(v.id); order.push(v.id);
    if (killer && killer.alive) { for (const it of v.inv) if (give(killer, it)) ev.loot.push(it); X.lv(killer, 1, true); if (has(killer, "aggressive")) moodBy(killer, 6); }
    lifeOnKill(v, killer, ev, wasAl);
    v.inv = [];
    if (M.houses) X.stat(v, "army", -4);
    if (cfg.rel) for (const p of alive()) {
      if (killer && p === killer) continue;
      const loved = p.partner === v.id, close = R[p.id][v.id] >= 50 || (v.al != null && p.al === v.al);
      if (!loved && !close) continue;
      if (killer) R[p.id][killer.id] = Math.min(R[p.id][killer.id], loved ? -95 : -65);
      moodBy(p, loved ? -45 : fam.has(pk(p.id, v.id)) ? -30 : -18);
      p.mem.push({ t: "lost", b: killer ? killer.id : null, x: v.id, love: loved, at: steps.length, done: false });
    }
    if (v.partner != null) P[v.partner].partner = null;
    // Su animal se queda con su pareja o un aliado que esté cerca; si no, vuelve a lo salvaje.
    if (v.pet) {
      const heir = alive().find((q) => !q.pet && (!MAP || q.z === v.z) && (v.partner === q.id || (wasAl != null && q.al === wasAl) || R[q.id][v.id] >= 50));
      if (heir) { heir.pet = v.pet; if (ev) ev.pet = [heir.id, v.pet.t, v.pet.n]; }
      v.pet = null;
    }
    v.al = null; v.wounds = 0;
  }
  // Probabilidad de que {A} gane a {B} en un enfrentamiento: nivel, y en casas también ejército.
  // El mejor arma que lleve suma a su fuerza (cuchillo +1, arco/lanza +1,5, hacha +2).
  const weapon = (p) => Math.max(0, ...p.inv.map((i) => (M.items && M.items[i] && M.items[i].pow) || 0));
  const night = () => (LF && MODS.includes("night")) || (!!curPh && /n/.test(curPh.id) && !/d/.test(curPh.id));
  const petPow = (p) => (p.pet && PETS[p.pet.t] ? PETS[p.pet.t].pow || 0 : 0);
  const power = (p) => p.lv + 2 + weapon(p) + petPow(p) + (night() && p.inv.includes("nightvision") ? 2 : 0) + (LF ? (has(p, "veteran") ? 2 : 0) - (has(p, "traumatized") ? 1.2 : 0) + (p.fury ? 2 : 0) - (fearHere(p) ? 1 : 0) : 0) + (has(p, "strong") ? 4 : 0) + (has(p, "aggressive") ? 1 : 0) - (has(p, "cowardly") ? 1.5 : 0) - cond(p) * 1.2 + (cfg.mood ? (p.mood < 35 ? -1.5 : p.mood >= 80 ? 1 : 0) : 0); // rasgo; ánimo; y el estado físico: herido, con hambre o con sed se pelea peor
  const winChance = (a, b) => {
    let sa = power(a), sb = power(b);
    if (M.houses && a.g !== b.g) { sa += H[a.g].army / 12; sb += H[b.g].army / 12; }
    return sa / (sa + sb);
  };

  // Elige los actores de una plantilla normal. {A} es siempre el primero de la cola.
  function choose(t, pool) {
    const a = pool[0];
    if (t.n === 1) return [a];
    const role = (i) => (t.by.includes(i) ? "K" : t.k.includes(i) ? "V" : "N");
    const picked = [a];
    let rest = pool.slice(1);
    for (let i = 1; i < t.n; i++) {
      let c = rest;
      if (t.ally) c = c.filter((p) => (TEAMS && !M.houses ? sameSide(a, p) : allied(a, p)));
      if (t.al === "form") c = c.filter((p) => !allied(a, p) && !(TEAMS && p.g === a.g) && R[a.id][p.id] > -40 && R[p.id][a.id] > -40);
      if (t.diff) c = c.filter((p) => p.g !== a.g);
      // Traición: a un aliado, a su pareja o a una casa aliada. En la Arena por equipos nunca a alguien de su distrito.
      if (t.same) c = c.filter((p) => (allied(a, p) || a.partner === p.id || (TEAMS && HS.get(pk(a.g, p.g)) === "ally") || (M.houses && p.g === a.g) || (!TEAMS && a.al == null && p.g === a.g)) && !(TEAMS && !M.houses && p.g === a.g));
      if (t.ally && t.k.length === 0) c = c.filter((p) => !has(p, "treacherous") || Math.random() < 0.7);
      // Coherencia: quien se enfrenta a muerte no puede ser del mismo bando (salvo traición),
      // y quien mata en equipo tiene que ser del mismo bando en casas.
      if (!t.same && t.k.length) for (let j = 0; j < i; j++) {
        if (role(j) !== "N" && role(i) !== "N" && role(j) !== role(i)) c = c.filter((p) => canFight(picked[j], p));
        if (TEAMS && role(j) === "K" && role(i) === "K") c = c.filter((p) => sameSide(picked[j], p));
      }
      if (t.side) {
        const need = t.side === "all" ? [...Array(i).keys()] : t.side.filter((pr) => pr.includes(i)).map((pr) => pr[0] === i ? pr[1] : pr[0]).filter((j) => j < i);
        for (const j of need) c = c.filter((p) => sameSide(picked[j], p));
        if (t.side !== "all" && t.side.some((pr) => pr.includes(i) && Math.max(...pr) > i)) c = c.filter((p) => rest.some((q) => q !== p && sameSide(p, q)));
      }
      if (!c.length) return null;
      const ra = role(0), rb = role(i);
      const score = (p) => {
        let s = Math.random() * 0.6;
        if (t.same || ra === "N" || rb === "N") return s + (t.al === "form" && cfg.rel ? R[a.id][p.id] / 40 : 0);
        const friends = allied(a, p) || p.g === a.g;
        const r = cfg.rel ? (R[a.id][p.id] + R[p.id][a.id]) / 80 : 0;
        const hs = TEAMS ? ({ war: 1.6, ally: -1.6 }[X.hs(a, p)] || 0) : 0;
        // rasgo: los afortunados y astutos salen menos como víctima; los agresivos, más como verdugo
        const wv = rb === "V" ? cond(p) * 0.3 + (cfg.mood && p.mood < 30 ? 0.3 : 0) - (MAP && baseHere(p) ? 0.5 : 0) : 0;
        const tr = wv + (rb === "V" ? -(has(p, "lucky") ? 0.7 : 0) - (has(p, "cunning") ? 0.4 : 0) - (has(p, "strong") ? 0.6 : 0) + (has(p, "clumsy") ? 0.4 : 0) + (has(p, "cowardly") ? 0.3 : 0)
          : rb === "K" ? (has(p, "aggressive") ? 0.6 : 0) - (has(p, "cowardly") ? 0.6 : 0) - (has(p, "kind") ? 0.4 : 0) : 0);
        return s + tr + (ra === rb ? (friends ? 1 : 0) + r - hs : (friends ? 0 : 1) - r + hs);
      };
      c = c.map((p) => [p, score(p)]).sort((x, y) => y[1] - x[1]).map((x) => x[0]);
      picked.push(c[0]);
      rest = rest.filter((p) => p !== c[0]);
    }
    return picked;
  }
  // Plantillas con req(): busca una combinación de actores que lo cumpla.
  function chooseReq(t, pool) {
    const a = pool[0];
    let rest = shuffle(pool.slice(1));
    if (t.pref) { const sg = t.pref === "high" ? 1 : -1; rest = rest.map((b) => [b, sg * (R[a.id][b.id] + R[b.id][a.id]) + Math.random() * 40]).sort((x, y) => y[1] - x[1]).map((x) => x[0]); }
    if (t.n === 1) return t.req(X, a) ? [a] : null;
    if (t.n === 2) { const b = rest.find((b) => t.req(X, a, b)); return b ? [a, b] : null; }
    for (const b of rest) for (const c of rest) if (b !== c && t.req(X, a, b, c)) return [a, b, c];
    return null;
  }
  const pickActors = (t, pool) => {
    if (!t.req) return choose(t, pool);
    const act = chooseReq(t, pool);
    // Coherencia también para las plantillas con req(): nadie mata a su pareja ni a su propio bando sin ser traición.
    if (act && t.k.length && !t.same) for (const i of t.by) for (const j of t.k) if (!canFight(act[i], act[j])) return null;
    return act;
  };
  // rasgo: cuánto le "pega" a {A} cada plantilla
  const traitMul = (a) => (t) => {
    let m = 1;
    if (t.need) m *= 2.5; // quien lleva un objeto tiende a usarlo
    if (t.love) m *= has(a, "romantic") ? 3 : 1;
    if (t.pref === "high") m *= has(a, "kind") ? 2 : has(a, "aggressive") ? 0.5 : 1;
    if (t.pref === "low") m *= has(a, "aggressive") ? 2.5 : has(a, "kind") ? 0.3 : 1;
    if (t.same || t.kind === "betray") m *= has(a, "treacherous") ? 5 : has(a, "loyal") ? 0 : 1;
    if (t.al === "break") m *= has(a, "treacherous") ? 3 : has(a, "loyal") ? 0 : 1;
    if (t.steal || (t.need === "rope" && t.k.length)) m *= has(a, "cunning") ? 2.5 : 1;
    if (t.k.length && t.k.includes(0) && !t.by.length) m *= (has(a, "clumsy") ? 2.5 : has(a, "lucky") ? 0.4 : has(a, "wise") ? 0.5 : 1) * (1 + cond(a) * 0.5);
    // Carismático: hace alianzas con facilidad. Ambicioso: busca botín y, cuando quedan pocos, rompe pactos
    // y va a por los demás. Sabio: evita los accidentes, sabe curar y encontrar recursos.
    if (t.al === "form") m *= has(a, "charismatic") ? 2.5 : has(a, "vengeful") ? 0.7 : 1;
    if (t.get.length || t.steal) m *= has(a, "ambitious") ? 1.6 : 1;
    if (t.heal && t.heal.length) m *= has(a, "wise") ? 1.8 : 1;
    if (has(a, "ambitious") && alive().length <= Math.max(4, P.length * 0.35) && (t.same || t.al === "break" || t.kind === "betray" || (t.k.length && t.by.includes(0)))) m *= 2.2;
    if (t.needWound) m *= a.wounds;
    if (t.k.length && t.by.includes(0)) m *= has(a, "aggressive") ? 1.6 : has(a, "cowardly") || has(a, "kind") ? 0.5 : 1;
    if (t.xp && t.xp.length) m *= has(a, "wise") || has(a, "ambitious") ? 1.8 : 1;
    if (t.kind === "war") m *= has(a, "ambitious") || has(a, "aggressive") ? 2.5 : has(a, "kind") ? 0.4 : 1;
    if (t.kind === "ally" || t.kind === "peace") m *= has(a, "charismatic") ? 2.5 : 1;
    if (t.kind === "sacrifice" || t.es.includes("se interpone")) m *= has(a, "loyal") ? 3 : has(a, "cowardly") ? 0.2 : 1;
    if (LF) {
      if (t.kind === "rare") m *= rareMul();
      if (t.get.some((g) => CO && CO.SPECIAL_IDS.includes(g))) m *= relicMul();
      if (t.k.length && t.by.includes(0)) m *= (a.fury ? 2.5 : 1) * (W === "fog" ? 0.6 : 1) * (a.goal && a.goal.t === "glory" ? 1.3 : 1);
      if (t.love && a.goal && a.goal.t === "love") m *= 2;
      if (t.love && W === "moon") m *= 1.5;
    }
    if (LF && MAP) { const c = textCtx(t); if (c.wx && c.wx.includes(W)) m *= 3; if (c.bio && MAP.zones[a.z] && c.bio.includes(MAP.zones[a.z].bio)) m *= 1.5; }
    if (CUSTOM && MAP.zones[a.z] && MAP.zones[a.z].danger && t.k.includes(0) && !t.by.length) m *= 2.2;
    return m * stratMul(a, t);
  };
  // Estrategia: cada persona hace lo que tiene sentido según su plan.
  function stratMul(a, t) {
    const pl = a.plan; if (!pl) return 1;
    const attack = t.k.length && t.by.includes(0), dies = t.k.includes(0) && !t.by.length, gets = t.get.length || t.steal;
    const supply = (t.eat && t.eat.length) || (t.drink && t.drink.length) || t.get.some((g) => g === "food" || g === "water" || g === "pack");
    switch (pl) {
      case "hunter": return attack ? 2.4 : t.al === "form" ? 0.6 : t.xp && t.xp.length ? 1.4 : 1;
      case "hider": return attack ? 0.25 : t.n >= 2 && !t.ally ? 0.6 : dies ? 0.7 : 1;
      case "social": return t.al === "form" || t.kind === "ally" || t.kind === "peace" ? 2.6 : attack ? 0.55 : t.n >= 2 ? 1.3 : 1;
      case "gatherer": return supply ? 2.4 : gets ? 1.8 : attack ? 0.7 : 1;
      case "explorer": return gets ? 2 : t.xp && t.xp.length ? 1.4 : 1;
      case "camper": return t.kind === "base" ? 3 : attack ? 0.8 : 1;
      case "opportunist": return t.al === "form" ? 1.8 : (t.same || t.kind === "betray") && alive().length <= Math.max(5, P.length * 0.4) ? 3 : 1;
      case "tamer": return attack ? 0.7 : 1;
      case "recover": return (t.heal && t.heal.length) || t.needWound ? 3 : attack ? 0.15 : t.al === "form" ? 1.6 : 1;
      case "forage": return supply ? 3.5 : attack && t.steal ? 1.5 : 1;
      case "endgame": return attack ? 3 : t.al === "form" ? 0.3 : 1;
    }
    return 1;
  }
  const actorLethal = (a, l) => Math.min(0.95, l * (has(a, "aggressive") ? 1.3 : 1) * (has(a, "kind") || has(a, "cowardly") ? 0.75 : 1) * (1 + cond(a) * 0.12)); // rasgo y estado

  const lastVar = new Map();
  // ¿Encaja este texto (o plantilla) con el terreno de p y el tiempo que hace?
  const modeBios = MAP ? new Set(MAP.zones.map((z) => z.bio).concat(Object.keys(M.biomes || {}))) : null;
  function ctxFits(t, p) {
    if (!MAP || !p) return true;
    const c = textCtx(t), zb = MAP.zones[p.z] ? MAP.zones[p.z].bio : null;
    if (c.bio && zb && c.bio.some((b) => modeBios.has(b)) && !c.bio.includes(zb)) return false;
    if (typeof W !== "undefined" && extra.life) {
      if (c.wx && !c.wx.includes(W)) return false;
      if (c.ban && c.ban.includes(W)) return false;
    }
    return true;
  }
  const variant = (text, who) => {
    if (!Array.isArray(text)) return text;
    // Solo las versiones que encajan con el terreno y el tiempo de quien protagoniza el evento.
    if (who && MAP) { const ok = text.filter((v) => ctxFits(v, who)); if (ok.length && ok.length < text.length) text = ok; }
    let i = ri(text.length);
    if (text.length > 1 && lastVar.get(text) === i) i = (i + 1 + ri(text.length - 1)) % text.length;
    lastVar.set(text, i); return text[i];
  };
  const base = (act, text) => ({ t: variant(text, act[0]), ids: act.map((p) => p.id), k: [], got: [], loot: [], stolen: [], al: null, broke: false, x: null, kind: null, rel: [], lv: [], house: [], stat: [], used: [], mood: [] });
  const pairs = (act) => { const o = []; for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) o.push([act[i], act[j]]); return o; };

  // Desesperación por agua o comida. Quien la padece suplica (amable o si hay confianza), roba (astuto)
  // o ataca (agresivo, sobre todo) a quien tiene lo que le falta. Puede salirle muy mal.
  function desperation(a, near, lethal, ph, dead) {
    const DT = SV && SV.desp;
    if (!DT || !cfg.survival || !M.survival) return null;
    const need = a.thirst >= 2 && !a.inv.includes("water") ? "water" : a.hunger >= 3 && !a.inv.includes("food") ? "food" : null;
    if (!need) return null;
    const marks = near.slice(1).filter((b) => b.inv.includes(need) && canFight(a, b));
    if (!marks.length) return null;
    const urge = (need === "water" ? a.thirst - 1 : a.hunger - 2) * 0.25 * (has(a, "aggressive") ? 1.6 : 1) * (has(a, "kind") ? 0.5 : 1) * (has(a, "cowardly") ? 0.6 : 1) * (has(a, "ambitious") ? 1.2 : 1);
    if (Math.random() > Math.min(0.75, urge)) return null;
    const b = marks.sort((x, y) => y.inv.filter((i) => i === need).length - x.inv.filter((i) => i === need).length)[0];
    const W = need === "water";
    const take = () => { b.inv.splice(b.inv.indexOf(need), 1); give(a, need); if (W) a.thirst = 0; else a.hunger = 0; };
    const done = (ev) => { ev.kind = "desperate"; if (MAP) ev.z = a.z; steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; return ev.ids; };
    // Suplicar: amables, o si hay confianza.
    if (has(a, "kind") || R[a.id][b.id] >= 25) {
      const yes = has(b, "kind") || R[b.id][a.id] >= 10 || b.inv.filter((i) => i === need).length >= 3;
      const ev = cur = base([a, b], yes ? (W ? DT.begW : DT.begF) : DT.begNo);
      if (yes) { take(); X.add(a, b, 25); } else X.add(a, b, -20);
      return done(ev);
    }
    // Robar: astutos.
    if (has(a, "cunning") && Math.random() < 0.7) {
      const ok = Math.random() < 0.65;
      const ev = cur = base([a, b], ok ? (W ? DT.stealW : DT.stealF) : DT.caught);
      if (ok) { take(); X.add(b, a, -35); } else { a.wounds = Math.min(3, a.wounds + 1); X.add(b, a, -30); }
      return done(ev);
    }
    // Atacar.
    const win = Math.random() < winChance(a, b) + (has(a, "aggressive") ? 0.08 : 0);
    if (win) {
      const lethalHit = alive().length > 2 && !over() && Math.random() < Math.min(0.7, lethal * 2.2);
      const ev = cur = base([a, b], lethalHit ? (W ? DT.killW : DT.killF) : (W ? DT.fightW : DT.fightF));
      if (lethalHit) { for (const it of b.inv.filter((i) => i === need)) give(a, it); if (W) a.thirst = 0; else a.hunger = 0; kill(b, a, ph, ev, dead); a.kills++; }
      else { take(); b.wounds = Math.min(3, b.wounds + 1); X.add(b, a, -45); X.mem(b, "attacked", { b: a }); }
      return done(ev);
    }
    const dies = alive().length > 2 && !over() && Math.random() < 0.3;
    const ev = cur = base([b, a], dies ? DT.failKill : DT.fail);
    if (dies) { kill(a, b, ph, ev, dead); b.kills++; } else { a.wounds = Math.min(3, a.wounds + 1); X.add(b, a, -30); }
    return done(ev);
  }

  // Eventos que salen de la memoria: llorar a alguien o vengarse (puede salir mal).
  function memoryEvent(a, pool, lethal, ph, dead) {
    if (!cfg.rel || !cfg.memory) return null;
    const thr = has(a, "vengeful") ? -40 : has(a, "kind") ? -75 : -55; // rasgo
    const grudge = pool.slice(1).filter((b) => R[a.id][b.id] <= thr && !(TEAMS && !M.houses && b.g === a.g)).sort((x, y) => R[a.id][x.id] - R[a.id][y.id])[0];
    if (grudge && alive().length > 2 && Math.random() < Math.min(0.8, lethal * (has(a, "vengeful") ? 2 : has(a, "cowardly") ? 0.7 : 1.3))) {
      const why = [...a.mem].reverse().find((m) => m.t === "lost" && m.b === grudge.id);
      const wins = Math.random() < winChance(a, grudge) + 0.15;
      const ev = cur = base([a, grudge], wins ? (why ? MT.revengeFor : MT.revenge) : MT.revengeFail);
      ev.x = why ? why.x : null; ev.kind = "revenge";
      if (allied(a, grudge)) { leave(a); ev.broke = true; }
      if (wins) {
        kill(grudge, a, ph, ev, dead); a.kills++;
        a.mem.push({ t: "avenged", b: grudge.id, x: ev.x, at: steps.length, done: true });
        if (why) why.done = true;
      } else { kill(a, grudge, ph, ev, dead); grudge.kills++; }
      return ev;
    }
    const lost = a.mem.find((m) => m.t === "lost" && !m.done && !m.mourned);
    if (lost && Math.random() < 0.45) {
      lost.mourned = true;
      const ev = cur = base([a], lost.love ? MT.mournLove : MT.mournFriend);
      ev.x = lost.x; ev.kind = "mourn";
      a.mem.push({ t: "mourned", b: null, x: lost.x, at: steps.length, done: true });
      return ev;
    }
    return null;
  }
  // Si todas las casas vivas son aliadas, la alianza se rompe: tiene que haber un ganador.
  function forceRupture() {
    const hs = aliveHouses();
    if (!TEAMS || hs.length < 2) return;
    for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) if (HS.get(pk(hs[i], hs[j])) !== "ally") return;
    const [ga, gb] = shuffle(hs).slice(0, 2);
    const a = pick(alive().filter((p) => p.g === ga)), b = pick(alive().filter((p) => p.g === gb));
    const ev = cur = base([a, b], M.ruptureText);
    X.setHs(a, b, "war"); ev.kind = "war";
    steps.push({ type: "ev", ev, left: alive().length, s: snap() });
  }

  // Al empezar cada fase: las heridas sin tratar empeoran, el hambre y la sed suben,
  // y quien está en estado crítico puede morir. Solo se cuentan los cambios importantes.
  const SV = extra.surv ? { ...extra.surv, ...(M.surv || {}) } : null;
  function upkeep(ph, dead) {
    if (!SV || (!cfg.survival && !MAP && !cfg.mood)) return;
    const food = !!M.survival && cfg.survival, evs = [];
    for (const p of shuffle(alive())) {
      if (over()) break;
      const say = (text, kind, pri) => evs.push({ p, text, kind, pri });
      // Quien lleva botiquín se cura la herida antes de que empeore.
      if (p.wounds > 0 && cfg.survival && p.inv.includes("medkit") && p.woundAge >= 1) {
        p.inv.splice(p.inv.indexOf("medkit"), 1); p.wounds--; p.woundAge = 0;
        evs.push({ p, text: SV.selfMed, kind: "share", pri: 1, used: "medkit" });
      }
      if (p.wounds > 0 && cfg.survival) {
        const q = alive().filter((q) => q !== p && (!MAP || q.z === p.z) && q.inv.includes("medkit") && (sameSide(p, q) || R[q.id][p.id] >= 50))[0];
        if (q && p.woundAge >= 1) { q.inv.splice(q.inv.indexOf("medkit"), 1); p.wounds--; p.woundAge = 0; X.add(p, q, 15); evs.push({ p: q, q: p, text: SV.shareMed, kind: "share", pri: 1, used: "medkit" }); }
      }
      if (p.wounds > 0 && cfg.survival) {
        p.woundAge++;
        if (p.woundAge >= 3 && Math.random() < 0.3 + 0.15 * p.wounds) { p.wounds = Math.min(3, p.wounds + 1); p.woundAge = 1; say(SV.woundWorse, "worse", 2); }
      }
      if (food) {
        const bio = MAP ? MAP.zones[p.z].bio : null, atBase = MAP && baseHere(p);
        p.thirst += (p.inv.includes("water") ? 0.5 : 0.75) * (bio === "desert" ? 1.5 : 1) * (atBase ? 0.5 : 1);
        p.hunger += 0.5 * (atBase ? 0.5 : 1);
        // Buscar agua y comida: es fácil encontrar algo, sobre todo con buen terreno o desde la base.
        const [fw, ff] = FORAGE[bio] || [0.45, 0.35], boost = (atBase ? 1.5 : 1) * (has(p, "wise") ? 1.3 : 1);
        const rich = CUSTOM ? MAP.zones[p.z].rich || 1 : 1;
        if (Math.random() < fw * boost * rich * (LF ? WMUL().water || 1 : 1) && give(p, "water")) evs.push({ p, text: SV.forageWater, kind: "forage", pri: 0, got: "water" });
        if (Math.random() < ff * boost * rich * (LF ? WMUL().food || 1 : 1) && give(p, "food")) evs.push({ p, text: SV.forageFood, kind: "forage", pri: 0, got: "food" });
        if (bio === "lake" || bio === "swamp") p.thirst = 0; // junto al agua no se pasa sed
        // Con cantimplora siempre se bebe a tiempo.
        if (p.thirst >= 2 && p.inv.includes("water")) { p.inv.splice(p.inv.indexOf("water"), 1); p.thirst = 0; evs.push({ p, text: SV.drink, kind: "drink", pri: 0, used: "water" }); }
        if (p.hunger >= 2.5 && p.inv.includes("food")) { p.inv.splice(p.inv.indexOf("food"), 1); p.hunger = 0; evs.push({ p, text: SV.eat, kind: "eat", pri: 0, used: "food" }); }
        // Aliados, compañeros y amigos comparten lo que tienen (en el mapa, solo si están en la misma zona).
        const near = (q) => q !== p && q.alive && (!MAP || q.z === p.z);
        const helper = (item) => alive().filter((q) => near(q) && q.inv.includes(item) && (sameSide(p, q) || R[q.id][p.id] >= 50)).sort((x, y) => R[y.id][p.id] - R[x.id][p.id])[0];
        if (p.thirst >= 2) { const q = helper("water"); if (q) { q.inv.splice(q.inv.indexOf("water"), 1); p.thirst = 0; X.add(p, q, 10); evs.push({ p: q, q: p, text: SV.shareWater, kind: "share", pri: 1, used: "water" }); } }
        if (p.hunger >= 2.5) { const q = helper("food"); if (q) { q.inv.splice(q.inv.indexOf("food"), 1); p.hunger = 0; q.hunger = Math.max(0, q.hunger - 1); X.add(p, q, 12); evs.push({ p: q, q: p, text: SV.shareFood, kind: "share", pri: 1, used: "food" }); } }
        if (p.thirst >= 3 && !p.warned.t) { p.warned.t = 1; say(SV.thirst, "worse", 1); }
        if (p.hunger >= 3 && !p.warned.h) { p.warned.h = 1; say(SV.hunger, "worse", 1); }
        if (p.thirst < 3) p.warned.t = 0;
        if (p.hunger < 3) p.warned.h = 0;
      }
      // Descansar en la base cura y anima.
      if (MAP && baseHere(p)) {
        p.mood = Math.min(95, p.mood + 3);
        if (p.wounds > 0 && cfg.survival && Math.random() < 0.3) { p.wounds--; p.woundAge = 0; if (SV.baseRest) say(SV.baseRest, "lift", 1); }
      }
      // Fuera de la tormenta: daño o muerte.
      if (MAP && !inStorm(p.z)) {
        if (Math.random() < 0.3 + 0.1 * p.wounds) { say(SV.stormDie, "die", 3); continue; }
        p.wounds = Math.min(3, p.wounds + 1); say(SV.stormHurt, "worse", 2);
      }
      // Ánimo: solo lo hunden las pérdidas (al morir alguien querido) y pasar tiempo sin nadie cerca.
      // La compañía de quien quieres lo levanta; estar con gente, aunque no sean amigos, lo va recuperando.
      if (cfg.mood && MT.sad) {
        const near = (q) => q !== p && q.alive && (!MAP || q.z === p.z);
        const company = alive().filter((q) => near(q) && (sameSide(p, q) || p.partner === q.id || R[p.id][q.id] >= 50));
        const anyone = MAP ? alive().some(near) : alive().some((q) => q !== p && (sameSide(p, q) || R[p.id][q.id] >= 50));
        const before = p.mood;
        if (company.length) { p.lonely = 0; p.mood = Math.min(90, p.mood + 6 + (company.some((q) => q.id === p.partner) ? 4 : 0)); }
        else if (anyone) { p.lonely = 0; if (p.mood < 55) p.mood += 2; }
        else { p.lonely = (p.lonely || 0) + 1; if (p.lonely >= 2) p.mood -= has(p, "cowardly") || has(p, "charismatic") ? 6 : 4; }
        p.mood = Math.max(0, Math.min(100, p.mood));
        if (company.length && before < 40 && p.mood >= 40) evs.push({ p, q: company[0], text: MT.lifted, kind: "lift", pri: 1 });
        if (p.lonely === 2 && MAP) say(MT.lonely, "sad", 0);
        if (p.mood < 30 && !p.warned.m) { p.warned.m = 1; say(MT.sad, "sad", 1); }
        if (p.mood >= 40) p.warned.m = 0;
        // Al límite: alguien cercano puede sostenerle; si no hay nadie, puede dejar de luchar.
        if (p.mood < 12 && alive().length > 1 && Math.random() < 0.22) {
          const helper = company.filter((q) => q.mood >= 35).sort((x, y) => R[y.id][p.id] - R[x.id][p.id])[0];
          if (helper) { p.mood += 30; X.add(p, helper, 25); evs.push({ p, q: helper, text: MT.held, kind: "lift", pri: 2 }); }
          else if (cfg.despair) { say(MT.despair, "die", 3); continue; }
        }
      }
      const c = cond(p);
      if (cfg.survival && c >= 3.5 && alive().length > 1 && Math.random() < 0.09 + (c - 3.5) * 0.1) {
        const cause = p.wounds * 1.2 >= Math.max(p.thirst - 2, (p.hunger - 2) * 0.7) ? SV.dieWounds : p.thirst - 2 >= (p.hunger - 2) * 0.7 ? SV.dieThirst : SV.dieHunger;
        say(cause, "die", 3);
      }
    }
    // Las muertes siempre se cuentan; del resto, solo unos pocos para no saturar.
    // Las alianzas y equipos ponen en común el agua y la comida (en el mapa, quienes están juntos).
    if (food) {
      const groups = new Map();
      for (const p of alive()) { if (p.al == null && p.partner == null && !TEAMS) continue; const k = (MAP ? p.z + "|" : "") + sideKey(p); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
      for (const g of groups.values()) {
        if (g.length < 2) continue;
        for (const it of ["water", "food"]) {
          const cnt = (p) => p.inv.filter((i) => i === it).length;
          const rich = g.filter((p) => cnt(p) >= 2).sort((a, b) => cnt(b) - cnt(a))[0], poor = g.filter((p) => cnt(p) === 0)[0];
          if (rich && poor && give(poor, it)) { rich.inv.splice(rich.inv.indexOf(it), 1); X.add(poor, rich, 5); evs.push({ p: rich, q: poor, text: it === "water" ? SV.poolWater : SV.poolFood, kind: "share", pri: 0, used: it }); }
        }
      }
    }
    // Se eligen los más importantes, pero se cuentan en el orden en que pasaron
    // (primero la herida empeora, después se desangra), y nunca después de morir.
    const keep = new Set(evs.filter((e) => e.kind === "die"));
    // Rutina (buscar, beber, comer): como mucho un aviso de cada tipo por fase; el resto pasa sin contarse.
    const one = {};
    for (const k of ["forage", "drink", "eat"]) { const l = evs.filter((e) => e.kind === k); one[k] = l[Math.floor(Math.random() * l.length)]; }
    evs.filter((e) => e.kind !== "die" && (!(e.kind in one) || e === one[e.kind])).sort((a, b) => b.pri - a.pri).slice(0, 4).forEach((e) => keep.add(e));
    for (const e of evs) {
      if (!keep.has(e)) continue;
      if (!e.p.alive || (e.q && !e.q.alive)) continue;
      if (e.kind === "die" && (over() || alive().length <= 1)) continue;
      const ev = cur = base(e.q ? [e.p, e.q] : [e.p], e.text);
      ev.kind = e.text === MT.despair ? "despair" : e.kind === "die" ? "starve" : e.kind === "worse" || e.kind === "sad" ? "worse" : e.kind === "forage" ? "find" : "relief";
      if (e.used) ev.used.push(e.used);
      if (e.got) ev.got.push(e.got);
      if (MAP) ev.z = e.p.z;
      if (e.kind === "die") kill(e.p, null, ph, ev, dead);
      steps.push({ type: "ev", ev, left: alive().length, s: snap() });
      cur = null;
    }
  }

  // ---- mapa: la tormenta se cierra, la gente se mueve y pasan eventos globales ----
  const sideKey = (p) => (TEAMS ? "g" + p.g : p.al != null ? "a" + p.al : p.partner != null && P[p.partner].alive ? "c" + Math.min(p.id, p.partner) : "p" + p.id);
  // Probabilidad de moverse según el plan de quien guía al grupo.
  function movP(g, z) {
    const others = alive().some((q) => q.z === z && !g.includes(q)), foes = alive().some((q) => q.z === z && !g.includes(q) && canFight(g[0], q));
    const pl = g[0].plan;
    if (LF && LF.WEATHER[W].move && Math.random() > LF.WEATHER[W].move) return 0;
    if (LF && noisy.size && (pl === "hunter" || pl === "endgame") && MAP.adj[z].some((n) => noisy.has(n))) return 0.95;
    if (pl === "camper") return 0.15;
    if (pl === "recover") return foes ? 0.7 : 0.2;
    if (pl === "hider") return foes ? 0.85 : 0.3;
    if (pl === "explorer") return 0.85;
    if (pl === "hunter" || pl === "endgame") return foes ? 0.15 : 0.9;
    if (pl === "forage") return 0.8;
    return others ? 0.35 : 0.75;
  }
  function moveAll() {
    if (!MAP) return;
    // El cierre del mapa (la tormenta) solo existe en la Arena.
    if (!M.noStorm) storm.r = Math.max(70, storm.r - storm.r0 * 0.075);
    const groups = new Map();
    for (const p of alive()) { const k = p.z + "|" + sideKey(p); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
    const moved = [], autoBuilt = [];
    for (const g of groups.values()) {
      const z = g[0].z, nb = MAP.adj[z], c = { x: storm.cx, y: storm.cy };
      let to = z;
      const foes = M.houses ? alive().filter((q) => X.hs(g[0], q) === "war") : [];
      if (!inStorm(z, 20)) to = nb.slice().sort((a, b) => dist(zc(a), c) - dist(zc(b), c))[0];
      else if (foes.length && Math.random() < 0.45) {
        // En guerra, el ejército marcha hacia la casa enemiga más cercana.
        const tz = foes.map((q) => q.z).sort((a, b) => dist(zc(a), zc(z)) - dist(zc(b), zc(z)))[0];
        if (tz !== z) { const st = nb.filter((x) => inStorm(x, 10)).sort((a, b) => dist(zc(a), zc(tz)) - dist(zc(b), zc(tz)))[0]; if (st != null) to = st; }
      }
      else if (!(baseHere(g[0]) && Math.random() < (["camper", "recover", "hider"].includes(g[0].plan) ? 0.98 : 0.9)) && Math.random() < movP(g, z)) {
        const thirsty = g.some((p) => p.thirst >= 2 && !p.inv.includes("water")), hungry = g.some((p) => p.hunger >= 2);
        const bold = g.some((p) => has(p, "aggressive"));
        const opts = nb.filter((x) => inStorm(x, 10)).map((x) => {
          const b = MAP.zones[x].bio; let w = 1;
          if (thirsty && (b === "lake" || b === "swamp")) w *= 4;
          if (hungry && (b === "forest" || b === "meadow")) w *= 2.5;
          // Se tiende a ir donde hay amigos o aliados; los agresivos buscan gente; casi nadie quiere ir solo a un sitio vacío.
          const there = alive().filter((q) => q.z === x), friends = there.filter((q) => sameSide(g[0], q) || R[g[0].id][q.id] >= 40).length;
          w *= (1 + friends * 1.5) * (bold ? 1 + there.length : there.length > 4 ? 0.7 : 1 + there.length * 0.6);
          if (has(g[0], "cowardly") && there.length > friends) w *= 0.5;
          if (MAP.zones[x].comm) w *= 2.5; // las comunidades de supervivientes atraen a la gente
          // Estrategia de quien guía al grupo.
          const pl = g[0].plan, foesThere = there.filter((q) => canFight(g[0], q)).length;
          if (pl === "hunter" || pl === "endgame") w *= 1 + foesThere * 1.5;
          if (pl === "hider" || pl === "recover") w *= foesThere ? 0.2 : 1.6;
          if (pl === "forage" && (b === "lake" || b === "swamp" || b === "forest" || b === "meadow")) w *= 3;
          if (pl === "social") w *= 1 + there.length * 0.8;
          if (pl === "tamer" && Object.values(PETS).some((v) => v.bio.includes(b))) w *= 2.5;
          if (pl === "explorer" && !there.length) w *= 1.5;
          return [x, w];
        });
        if (opts.length) { let tot = opts.reduce((s, o) => s + o[1], 0) * Math.random(); for (const [x, w] of opts) { tot -= w; if (tot <= 0) { to = x; break; } } }
      }
      if (to !== z) { g.forEach((p) => { p.z = to; }); moved.push([g, !inStorm(z, 20)]); }
      // Quien se queda en un sitio seguro puede instalarse y levantar una base.
      else if (M.autoBase && inStorm(z, 70) && !bases.some((b) => b.alive && b.z === z && baseOwner(b, g[0])) && bases.filter((b) => b.alive).length < Math.max(3, alive().length / 2) && Math.random() < (g.length > 1 ? 0.3 : 0.12) * (g[0].plan === "camper" ? 3 : 1)) {
        const b = { id: nextBase++, z, members: g.map((p) => p.id), alive: true, color: g[0].g };
        bases.push(b);
        const ev = cur = base(g.slice(0, 4), g.length > 1 ? M.autoBase.group : M.autoBase.solo);
        ev.kind = "base"; ev.z = z; ev.base = ["up", b.id];
        autoBuilt.push(ev); cur = null;
      }
    }
    // Se cuentan unos pocos movimientos para que la historia no se llene de viajes.
    moved.sort((a, b) => Number(b[1]) - Number(a[1]) || b[0].length - a[0].length);
    for (const [g, fled] of moved.slice(0, 3)) {
      const ev = cur = base(g.slice(0, 4), fled ? M.travelText.flee : g.length > 1 ? M.travelText.group : M.travelText.solo);
      ev.kind = "travel"; ev.z = g[0].z;
      steps.push({ type: "ev", ev, left: alive().length, s: snap() });
      cur = null;
    }
    for (const ev of autoBuilt.slice(0, 2)) steps.push({ type: "ev", ev, left: alive().length, s: snap() });
  }
  function globalEvent(ph, dead, r) {
    const forced = LF && pace > 1.4 && !M.houses && !M.zombies && Math.random() < 0.5;
    if (!MAP || !M.globals || r < 2 || (!forced && Math.random() > 0.3 + r * 0.02)) return;
    const occupied = [...new Set(alive().map((p) => p.z))];
    const g = weighted(M.globals.filter((x) => !x.needPeople || occupied.length), fresh)[0];
    if (g) markUsed(g);
    if (!g) return;
    const z = g.anywhere ? ri(MAP.zones.length) : pick(g.needPeople ? occupied : MAP.zones.map((_, i) => i).filter((i) => inStorm(i)));
    const here = alive().filter((p) => p.z === z);
    const ev = cur = base(g.all ? [] : here.slice(0, 6), g.t);
    // Un suceso global del clima (ventisca, helada, niebla…) cambia el tiempo del día.
    let wxChange = null;
    if (LF) { const c = textCtx(ev.t); if (c.wx && !c.wx.includes(W)) { W = c.wx[0]; wxChange = W; } }
    ev.kind = "global"; ev.z = z; ev.gid = g.id;
    // Quien está en su base (y la base sigue en pie) casi siempre se libra de lo peor.
    const saved = [], w0 = new Map(alive().map((p) => [p, p.wounds]));
    const safe = (p) => { const b = baseHere(p); if (b && Math.random() < 0.85) { if (!saved.includes(p)) saved.push(p); return true; } return false; };
    g.fx({ X, z, here, all: alive(), safe, spawnW: (zz, n) => { for (let i = 0; i < n; i++) walkers.push({ id: nextW++, z: zz, of: null, alive: true }); }, clearW: (zz, share = 1) => { let c = 0; for (const w of wHere(zz)) if (Math.random() < share) { w.alive = false; c++; } ev.wk = c; }, kill: (v) => { if (alive().length > 1 && !over()) kill(v, null, ph, ev, dead); }, storm, bases, raze: (b) => { b.alive = false; ev.base = ["down", b.id]; }, give, pick });
    // Se deja claro a quién le ha pasado qué: quién muere, quién sale herido y quién se salva en su base.
    const hurt = [...w0].filter(([p, w]) => p.alive && p.wounds > w).map(([p]) => p.id);
    const ok = saved.filter((p) => p.alive).map((p) => p.id);
    ev.out = { k: ev.k.slice(), hurt, safe: ok };
    ev.ids = [...new Set([...ev.k, ...hurt, ...ok, ...ev.ids])].slice(0, 8);
    steps.push({ type: "ev", ev, left: alive().length, s: snap(), ...(wxChange ? { w: wxChange } : {}) });
    cur = null;
  }

  // ---- animales, estrategias y objetos legendarios ----
  const CT = CO ? CO.CT : {};
  const usedNames = new Set();
  // Pone el nombre y la especie del animal en un texto ($N, $K).
  const petT = (text, pet) => {
    const t0 = Array.isArray(text) ? pick(text) : text, kk = PETS[pet.t].k;
    const one = (lg) => { let x = t0[lg].replace(/\$N/g, pet.n).replace(/\$K/g, kk[lg]); if (lg === "es") x = x.replace(/\ba el /g, "al ").replace(/\bde el /g, "del "); return x.charAt(0).toUpperCase() + x.slice(1); };
    return { es: one("es"), en: one("en") };
  };
  const rnd = Math.random;
  function guard(v, k, act, ph, dead) {
    const mk = (ids, text, kind = "escape") => { const ev = cur = base(ids, text); ev.kind = kind; if (MAP) ev.z = v.z; if (LF && kind !== "sacrifice") v.fame.escapes++; return ev; };
    const hit = () => { if (cfg.rel && k) { X.add(v, k, -40); X.mem(v, "attacked", { b: k }); } };
    if (k) {
      if (v.inv.includes("armor") && rnd() < 0.6) {
        const brk = rnd() < 0.35, ev = mk([k, v], brk ? CT.armorBreak : CT.armor); ev.used.push("armor");
        if (brk) v.inv.splice(v.inv.indexOf("armor"), 1); hit(); return ev;
      }
      if (v.inv.includes("cloak") && rnd() < 0.4) { const ev = mk([k, v], CT.cloak); ev.used.push("cloak"); return ev; }
      if (v.pet && PETS[v.pet.t]) {
        const pp = PETS[v.pet.t];
        if (pp.scout && rnd() < pp.scout * 0.5) { const ev = mk([k, v], petT(CT.petWarn, v.pet)); ev.petAct = [v.id, v.pet.t]; hit(); return ev; }
        if (pp.mount && rnd() < pp.mount) { const ev = mk([k, v], petT(CT.horseFlee, v.pet)); ev.petAct = [v.id, v.pet.t]; hit(); return ev; }
        if (pp.guard && rnd() < pp.guard) {
          if (!pp.myth && rnd() < (pp.pow >= 3 ? 0.15 : 0.35)) { const ev = mk([k, v], petT(CT.petDies, v.pet), "sacrifice"); ev.petLost = [v.id, v.pet.t, v.pet.n]; v.pet = null; moodBy(v, -20); hit(); return ev; }
          const ev = mk([k, v], petT(CT.petGuard, v.pet)); ev.petAct = [v.id, v.pet.t]; k.wounds = Math.min(3, k.wounds + 1); hit(); return ev;
        }
      }
      // Su pareja o un aliado que esté cerca puede plantarse delante.
      const prot = alive().filter((q) => q !== v && q !== k && !act.includes(q) && (!MAP || q.z === v.z) && (v.partner === q.id || allied(v, q) || (TEAMS && sameSide(v, q))) && canFight(q, k))
        .sort((a, b) => (b.id === v.partner) - (a.id === v.partner))[0];
      if (prot) {
        const lover = prot.id === v.partner;
        const p = (lover ? 0.45 : 0.25) * (has(prot, "loyal") ? 1.6 : 1) * (has(prot, "cowardly") ? 0.4 : 1) * (prot.plan === "recover" ? 0.4 : 1) * (LF && ((prot.goal && prot.goal.t === "protect" && prot.goal.x === v.id) || prot.debt === v.id) ? 2 : 1);
        if (rnd() < p) {
          if (rnd() < 0.22 * lethalMul && alive().length > 2) {
            const ev = mk([k, v, prot], lover ? CT.partnerDies : CT.allyDies, "sacrifice");
            ev.saver = prot.id; if (LF) prot.fame.saves++; kill(prot, k, ph, ev, dead); k.kills++; if (v.alive) X.mem(v, "sacrificed", { b: prot }); return ev;
          }
          const ev = mk([k, v, prot], lover ? CT.partnerSaves : CT.allySaves); ev.saver = prot.id;
          if (rnd() < 0.5) k.wounds = Math.min(3, k.wounds + 1);
          X.add(v, prot, 25); X.mem(v, "saved", { b: prot }); if (cfg.rel) X.add(k, prot, -30); hit();
          if (LF) { prot.fame.saves++; v.debt = prot.id; if (prot.debt === v.id) prot.debt = null; if (has(prot, "cowardly")) { prot.traits.splice(prot.traits.indexOf("cowardly"), 1); earn(prot, "fearless"); } }
          return ev;
        }
      }
    }
    if (v.pet && PETS[v.pet.t] && PETS[v.pet.t].myth === "revive" && (v.pet.spent == null || r - v.pet.spent >= 4) && alive().length > 2) {
      v.pet.spent = r; v.wounds = 0; const ev = mk([v], petT(CT.revive, v.pet), "myth"); ev.petAct = [v.id, v.pet.t]; ev.revive = true; return ev;
    }
    if (v.inv.includes("amulet") && alive().length > 2) { const ev = mk([v], CT.amulet); v.inv.splice(v.inv.indexOf("amulet"), 1); ev.used.push("amulet"); return ev; }
    return null;
  }
  // Cada fase: el animal caza, explora o hace compañía; se puede domesticar uno nuevo; se usa el elixir
  // si hace falta; y cada uno revisa su plan (y lo cuenta si cambia).
  function compUpkeep(ph, dead) {
    if (!CO) return;
    const evs = [];
    const push = (ids, text, kind, extra = {}) => evs.push({ ids, text, kind, ...extra });
    const few = alive().length <= Math.max(3, Math.ceil(P.length * 0.18));
    for (const p of shuffle(alive())) {
      // Elixir: lo cura todo cuando de verdad hace falta.
      if (p.inv.includes("elixir") && (p.wounds >= 2 || (p.ill && (p.illStage || 0) >= 1) || cond(p) >= 3.5)) {
        p.inv.splice(p.inv.indexOf("elixir"), 1); p.wounds = 0; p.woundAge = 0; p.hunger = 0; p.thirst = 0;
        for (const a of arcs) if (!a.done && a.type === "illness" && a.ids[0] === p.id) { a.done = true; if (ARCS.illness.onEnd) ARCS.illness.onEnd([p], a); }
        p.ill = 0; push([p], CT.elixir, "relief", { used: "elixir", pri: 3 });
      }
      // El animal hace lo suyo.
      if (p.pet && PETS[p.pet.t]) {
        const pp = PETS[p.pet.t];
        if (pp.hunt && M.survival && cfg.survival && rnd() < pp.hunt * 0.6 && give(p, "food")) { if (p.hunger >= 1.5) p.hunger = 0; push([p], petT(CT.hunt, p.pet), "find", { got: "food", pri: 0, pet: true }); }
        else if (pp.scout && M.pack && rnd() < pp.scout * 0.1) { const it = pick(M.pack); if (give(p, it)) push([p], petT(CT.scoutFind, p.pet), "find", { got: it, pri: 1, pet: true }); }
        else if (pp.comfort) { moodBy(p, pp.comfort); if (p.mood < 50 && rnd() < 0.25) push([p], petT(CT.comfort, p.pet), "lift", { pri: 0, pet: true }); }
      }
      // Poderes de las criaturas mitológicas.
      if (p.pet && PETS[p.pet.t] && PETS[p.pet.t].myth) {
        const my = PETS[p.pet.t].myth;
        if (my === "heal" && (p.wounds > 0 || p.ill)) {
          p.wounds = Math.max(0, p.wounds - 1); p.woundAge = 0;
          if (p.ill) { for (const a of arcs) if (!a.done && a.type === "illness" && a.ids[0] === p.id) { a.done = true; if (ARCS.illness.onEnd) ARCS.illness.onEnd([p], a); } p.ill = 0; }
          if (rnd() < 0.6) push([p], petT(CT.unicornHeal, p.pet), "myth", { pri: 2, pet: true });
        }
        if (my === "fire" && rnd() < 0.2) {
          const foe = alive().find((q) => q !== p && (!MAP || q.z === p.z) && canFight(p, q));
          if (foe) {
            if (foe.wounds >= 1 && rnd() < 0.35 * lethalMul && alive().length > 2) push([p, foe], petT(CT.dragonKill, p.pet), "myth", { pri: 3, killB: true });
            else { foe.wounds = Math.min(3, foe.wounds + 1); if (cfg.rel) X.add(foe, p, -30); push([p, foe], petT(CT.dragonFire, p.pet), "myth", { pri: 2 }); }
          }
        }
        if (my === "fly" && rnd() < 0.08) { X.lv(p, 1); push([p], petT(CT.griffinFly, p.pet), "myth", { pri: 1, pet: true }); }
        if (my === "guide" && rnd() < 0.12) { give(p, "food"); give(p, "water"); p.hunger = 0; p.thirst = 0; moodBy(p, 10); push([p], petT(CT.stagGuide, p.pet), "myth", { pri: 2, pet: true }); }
      }
      // Domesticar un animal de la zona.
      if (!p.pet && MAP) {
        const bio = MAP.zones[p.z].bio, wild = Object.entries(PETS).filter(([, v]) => v.bio.includes(bio));
        const tries = 0.007 * (LF && (WMUL().pets || MODS.includes("beasts")) ? 3 : 1) * (p.strat === "tamer" ? 5 : 1) * (has(p, "kind") ? 1.5 : 1) * (p.plan === "recover" || p.plan === "endgame" ? 0.3 : 1);
        if (wild.length && rnd() < tries) {
          const ww = (v) => v.w * (v.myth ? mythMul() : 1);
          const tot = wild.reduce((s2, [, v]) => s2 + ww(v), 0); let x = rnd() * tot, t = wild[0][0];
          for (const [id, v] of wild) { x -= ww(v); if (x <= 0) { t = id; break; } }
          const pp = PETS[t], food = p.inv.includes("food");
          const ok = (pp.myth ? 0.5 : 1) * (1 - pp.tame * 0.85) + (food ? 0.2 : 0) + (has(p, "wise") || has(p, "kind") ? 0.15 : 0) + (p.strat === "tamer" ? 0.2 : 0);
          const NM = pp.myth ? CO.MYTH_NAMES : CO.PET_NAMES;
          const free = NM.filter((nm) => !usedNames.has(nm)), nm = free.length ? pick(free) : pick(NM);
          const wildPet = { t, n: nm };
          if (rnd() < ok) {
            if (food) p.inv.splice(p.inv.indexOf("food"), 1);
            usedNames.add(nm); p.pet = wildPet; if (p.fame) p.fame.tames++; moodBy(p, pp.myth ? 25 : 10);
            push([p], petT(pp.myth ? CT.tameMyth : CT.tame, wildPet), pp.myth ? "myth" : "tame", { pri: 3, petNew: true });
          } else if (pp.myth) { if (rnd() < 0.5) push([p], petT(CT.tameMythFail, wildPet), "myth", { pri: 2 }); }
          else if (pp.pow >= 1.5 && rnd() < 0.3) {
            if (pp.pow >= 3 && rnd() < 0.3 * lethalMul && alive().length > 2) push([p], petT(CT.tameDie, wildPet), "die", { pri: 3 });
            else { p.wounds = Math.min(3, p.wounds + 1); push([p], petT(CT.tameHurt, wildPet), "worse", { pri: 1 }); }
          } else if (rnd() < 0.3) push([p], petT(CT.tameFail, wildPet), "comic", { pri: 0 });
        }
      }
      // Revisar el plan.
      if (!p.strat) continue;
      const lacking = M.survival && cfg.survival && ((p.thirst >= 2 && !p.inv.includes("water")) || (p.hunger >= 2.5 && !p.inv.includes("food")));
      const plan = p.wounds >= 2 || (p.ill && (p.illStage || 0) >= 1) || cond(p) >= 3.5 ? "recover"
        : lacking ? "forage"
        : few && !TEAMS && p.strat !== "hunter" && p.strat !== "opportunist" && cond(p) < 2 ? "endgame"
        : p.strat;
      if (plan !== p.plan) {
        const was = p.plan; p.plan = plan;
        const text = plan === "recover" ? CT.toRecover : plan === "forage" ? CT.toForage : plan === "endgame" ? CT.toEndgame : was === "recover" || was === "forage" ? CT.backToPlan : null;
        if (text && (plan === "endgame" || rnd() < 0.45)) push([p], text, "plan", { pri: plan === "endgame" ? 2 : 1, plan });
      }
    }
    // Encuentro con una criatura salvaje: rarísimo.
    const encs = MAP && CO.MYTH_ENC ? CO.MYTH_ENC.filter((e) => e.modes.includes(M.id)) : [];
    if (encs.length && rnd() < 0.035 * mythMul() && alive().length > 3) {
      const opts = [];
      for (const e of encs) for (const z of new Set(alive().map((q) => q.z))) if (e.bio.includes(MAP.zones[z].bio)) opts.push([e, z]);
      if (opts.length) {
        const [e, z] = pick(opts), here = shuffle(alive().filter((q) => q.z === z)), v = here[0];
        const L2 = (k) => CT[k];
        if (e.id === "spirit") { for (const q of here) { q.wounds = 0; q.woundAge = 0; moodBy(q, 15); } push(here.slice(0, 4), L2("spirit"), "myth", { pri: 3 }); }
        else if (e.id === "sphinx") {
          if (has(v, "wise") || has(v, "cunning") || v.lv >= 6) { const it = M.items ? pick(CO.SPECIAL_IDS.filter((i) => M.items[i])) : null; if (it) give(v, it); else X.lv(v, 2); push([v], L2("sphinxWin"), "myth", { pri: 3, got: it }); }
          else { v.wounds = Math.min(3, v.wounds + 1); push([v], L2("sphinxLose"), "myth", { pri: 2 }); }
        } else if (e.id === "siren") {
          const res = here.find((q) => q !== v && (allied(v, q) || R[q.id][v.id] >= 40));
          if (res) { X.add(v, res, 30); push([v, res], L2("sirenSaved"), "myth", { pri: 3 }); }
          else if (rnd() < 0.6 * lethalMul) push([v], L2("siren"), "myth", { pri: 3, die: true }); 
        } else {
          const safe = v.inv.includes("cloak") || has(v, "lucky") || (e.id === "basilisk" && has(v, "wise"));
          const dies = !safe && rnd() < (e.id === "basilisk" ? 0.7 : 0.5) * lethalMul;
          if (dies) push([v], L2(e.id), "myth", { pri: 3, die: true });
          else { v.wounds = Math.min(3, v.wounds + (e.id === "basilisk" ? 0 : 1)); push([v], L2(e.id + "Esc") || L2(e.id), "myth", { pri: 3 }); }
        }
        const last = evs[evs.length - 1]; if (last) { last.z = z; last.enc = e.id; }
      }
    }
    // Las muertes y las domas siempre se cuentan; del resto, unas pocas.
    const keep = evs.filter((e) => e.kind === "die" || e.petNew || e.used === "elixir" || e.kind === "myth");
    const rest = evs.filter((e) => !keep.includes(e)).sort((a, b) => b.pri - a.pri);
    const seenPet = rest.filter((e) => e.pet).slice(0, 1), plans = rest.filter((e) => e.kind === "plan").slice(0, 2), other = rest.filter((e) => !e.pet && e.kind !== "plan").slice(0, 1);
    for (const e of [...keep, ...seenPet, ...plans, ...other]) {
      if (over() || e.ids.some((q) => !q.alive)) continue;
      if ((e.kind === "die" || e.die || e.killB) && alive().length <= 2) continue;
      const ev = cur = base(e.ids, e.text);
      ev.kind = e.kind === "die" ? "starve" : e.kind; if (MAP) ev.z = e.ids[0].z;
      if (e.used) ev.used.push(e.used); if (e.got) ev.got.push(e.got);
      if (e.plan) ev.plan = [e.ids[0].id, e.plan];
      if (e.petNew && e.ids[0].pet) { ev.petAct = [e.ids[0].id, e.ids[0].pet.t]; ev.tamed = true; }
      if (e.z != null) ev.z = e.z;
      if (e.enc) ev.enc = e.enc;
      if (e.kind === "die" || e.die) { if (alive().length > 2) kill(e.ids[0], null, ph, ev, dead); else continue; }
      if (e.killB && e.ids[1].alive && alive().length > 2) { kill(e.ids[1], e.ids[0], ph, ev, dead); e.ids[0].kills++; }
      steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null;
    }
  }

  // ---- vida interior, memoria, mundo vivo, grupos y narrador (extra.life) ----
  const LQ = [];
  const lpush = (ids, text, kind, o = {}) => LQ.push({ ids, text, kind, pri: 1, ...o });
  // Cambia $X por un texto (o un {es,en}) y pone en mayúscula la primera letra.
  const subX = (text, x) => {
    const t0 = Array.isArray(text) ? pick(text) : text;
    const one = (lg) => { const v = x == null ? "" : typeof x === "object" ? (x[lg] ?? x.es) : x; let s2 = t0[lg].replace(/\$X/g, v); if (lg === "es") s2 = s2.replace(/\bde el /g, "del ").replace(/\ba el /g, "al "); return s2.charAt(0).toUpperCase() + s2.slice(1); };
    return { es: one("es"), en: one("en") };
  };
  const zname = (z) => (MAP ? MAP.zones[z].name : { es: "", en: "" });
  const zoneMates = (p) => alive().filter((q) => q !== p && (!MAP || q.z === p.z));
  const close = (a, b) => a.partner === b.id || allied(a, b) || R[a.id][b.id] >= 50;
  const addSecret = (p, t, v) => { if (LF && p && !p.secrets.some((s) => s.t === t && s.v === (v ? v.id : null))) p.secrets.push({ t, v: v ? v.id : null }); };
  const earn = (p, tr, extra = {}) => { if (!LF || has(p, tr)) return; p.traits.push(tr); const ges = LF.EARNED[tr].n.es.toLowerCase(); lpush([p], subX(LF.LT.earned, { es: /o$/.test(ges) ? ges.slice(0, -1) + "{A:o}" : ges, en: LF.EARNED[tr].n.en.toLowerCase() }), "earned", { must: true, earned: tr, ...extra }); };
  const fearHere = (p) => LF && p.fear && matchSpot(LF.FEARS[p.fear], p);
  function matchSpot(d, p) {
    if (!d) return false;
    if (d.bio && MAP && d.bio.includes(MAP.zones[p.z].bio)) return true;
    if (d.night && night()) return true;
    const mates = zoneMates(p);
    if (d.crowd && mates.length >= 3) return true;
    if (d.alone && MAP && !mates.length) return true;
    if (d.pets && (p.pet || mates.some((q) => q.pet))) return true;
    return false;
  }
  // Estado del mundo
  let W = "sun", pace = 1, quiet = 0, lastDeaths = [], beast = null, sinceCruel = 0;
  const truces = new Map(), tribes = new Map(), leaders = new Map();
  const truced = (a, b) => a.al != null && b.al != null && a.al !== b.al && (truces.get(pk(a.al, b.al)) || 0) >= r;
  const WMUL = () => (LF ? LF.WORLD[world] || {} : {});
  const mythMul = () => (LF ? (NARR.myth || 1) * (WMUL().myth || 1) * (W === "moon" ? 3 : 1) : 1);
  const rareMul = () => (LF ? (NARR.rare || 1) * (WMUL().rare || 1) : 1);
  const relicMul = () => (LF ? (WMUL().relic || 1) * (MODS.includes("relics") ? 3 : 1) : 1);
  const LF = extra.life || null;
  const MODS = LF ? (cfg.mods || []) : [];
  const narrKey = LF ? (LF.NARRATORS[cfg.narrator] ? cfg.narrator : pick(Object.keys(LF.NARRATORS))) : null;
  const NARR = LF ? LF.NARRATORS[narrKey] : {};
  const world = LF ? pick(Object.keys(LF.WORLD)) : null;
  const pickWeather = () => {
    const wv = WMUL().weather;
    const ks = Object.keys(LF.WEATHER).filter((k) => !(M.houses && k === "moon" && false));
    const tot = ks.reduce((s2, k) => s2 + LF.WEATHER[k].w * (k === wv ? 4 : 1), 0); let x = Math.random() * tot;
    for (const k of ks) { x -= LF.WEATHER[k].w * (k === wv ? 4 : 1); if (x <= 0) return k; }
    return "sun";
  };
  function initLife() {
    if (!LF) return;
    const likes = Object.keys(LF.LIKES), fears = Object.keys(LF.FEARS);
    for (const p of P) {
      p.traits0 = p.traits.slice(); p.like = pick(likes); p.fear = pick(fears.filter((f) => f !== p.like)); p.quirk = ri(LF.QUIRKS.length);
      p.fame = { kills: 0, betray: 0, saves: 0, escapes: 0, comic: 0, tames: 0, beast: 0 };
      p.nick = null; p.secrets = []; p.knows = []; p.debt = null; p.vow = null; p.stress = 0; p.fury = 0; p.mourned = new Set(); p.visited = new Set(); p.goalDone = false; p.wname = null; p.lastSponsor = -9;
      const friend = P.filter((q) => q !== p && (q.id === p.partner || fam.has(pk(p.id, q.id)) || R[p.id][q.id] >= 50));
      const opts = ["home", "glory", "love", "survive", "wealth", "beast"].concat(friend.length ? ["protect", "protect"] : []);
      const g = pick(opts);
      p.goal = g === "protect" ? { t: g, x: pick(friend).id } : { t: g };
      if (g === "love" && p.partner != null) p.goal = { t: "home" };
    }
    // Modificadores de partida
    if (MODS.includes("wounded")) for (const p of P) p.wounds = 1;
    if (MODS.includes("hungry")) for (const p of P) { p.hunger = 2; p.thirst = 1.5; }
    if (MODS.includes("couples") && cfg.rel) { const singles = shuffle(P.filter((p) => p.partner == null)); for (let i = 0; i + 1 < singles.length; i += 2) if (X.compat(singles[i], singles[i + 1]) || cfg.romance === "free") X.couple(singles[i], singles[i + 1]); }
    if (MODS.includes("relics") && M.items && CO) for (const p of P) if (Math.random() < 0.3) give(p, pick(CO.SPECIAL_IDS.filter((i) => M.items[i])));
    // Lugares especiales
    if (MAP && !CUSTOM) {
      const kinds = shuffle(Object.keys(LF.PLACES).filter((k) => !LF.PLACES[k].modes || LF.PLACES[k].modes.includes(M.id)));
      let placed = 0;
      for (const k of kinds) {
        if (placed >= (MAP.zones.length > 16 ? 3 : 2)) break;
        const zs = MAP.zones.map((z, i) => i).filter((i) => LF.PLACES[k].bio.includes(MAP.zones[i].bio) && !MAP.zones[i].special && !MAP.zones[i].comm);
        if (!zs.length) continue;
        const z = pick(zs); MAP.zones[z].special = { k, used: false }; placed++;
      }
    }
    if (MAP) {
      // Bestia legendaria (en un mapa personalizado, sale de su guarida si la hay)
      const lair = CUSTOM ? MAP.zones.findIndex((zz) => zz.lair) : -1;
      if (lair >= 0 || (!CUSTOM || MAP.beasts !== false) && (Math.random() < 0.45 || WMUL().beast || MODS.includes("beasts"))) {
        const set = LF.BEAST[M.houses ? "casas" : M.zombies ? "zombis" : "arena"];
        const [es, en] = pick(set); beast = { z: lair >= 0 ? lair : ri(MAP.zones.length), t: { es, en }, name: null, kills: 0, alive: true, seen: false };
      }
    }
  }
  const beastLabel = () => (beast.name ? beast.name : { es: "un " + beast.t.es.toLowerCase(), en: "a " + beast.t.en.toLowerCase() });
  // Al empezar cada ronda: el tiempo cambia.
  function newWeather() { if (LF) W = MODS.includes("night") ? "moon" : pickWeather(); }

  // Lo que pasa cuando muere alguien: últimas palabras, juramentos, furia, trauma, herencia, culpa.
  function lifeOnKill(v, killer, ev, wasAl) {
    if (!LF) return;
    const nameOf = (id) => P[id].name;
    const nm = (t, b) => { const t0 = pick(t); return { es: t0.es.replace(/\{B\}/g, b), en: t0.en.replace(/\{B\}/g, b) }; };
    if (ev && Math.random() < 0.35) {
      let lw = null;
      if (ev.kind === "stupid") lw = pick(LF.LT.lastComic);
      else if (v.pet && Math.random() < 0.4) lw = subX(LF.LT.lastPet, v.pet.n);
      else if (v.partner != null && P[v.partner].alive) lw = nm(LF.LT.lastLove, nameOf(v.partner));
      else if (killer && Math.random() < 0.6) lw = nm(LF.LT.lastKiller, killer.name);
      else if (v.goal && v.goal.t === "home") lw = pick(LF.LT.lastHome);
      if (lw) ev.last = [v.id, lw];
    }
    if (killer && killer.alive) {
      killer.fame.kills++;
      const wasClose = (wasAl != null && killer.al === wasAl) || v.partner === killer.id;
      if (has(killer, "kind")) killer.stress += 1.5;
      if (wasClose) { killer.stress += has(killer, "loyal") || has(killer, "kind") ? 3 : 1; killer.fame.betray++; addSecret(killer, "betray", v); }
      else if (R[v.id][killer.id] > 20 && Math.random() < 0.4) addSecret(killer, "murder", v);
      if (killer.debt === v.id) { killer.fame.betray += 2; killer.debt = null; if (ev) ev.debtBetray = killer.id; }
      if (v.wname && killer.inv.includes(v.wname.it)) { killer.wname = v.wname; if (ev) ev.wInherit = [killer.id, v.wname.n]; }
      for (const p of alive()) if (p.vow && p.vow.t === v.id && p === killer) { p.vow = null; lpush([p], LF.MT2.vowDone, "vow", { must: true, x: p.vowFor ?? v.id }); if (p.goal && p.goal.t === "revenge") p.goalDoneNow = true; }
    } else if (v.inv.length) {
      const heir = alive().find((q) => (!MAP || q.z === v.z) && (v.partner === q.id || (wasAl != null && q.al === wasAl)));
      if (heir) { let n = 0; for (const it of v.inv) if (give(heir, it)) n++; if (n && ev) ev.inherit = heir.id; }
    }
    // Quien quería a la víctima: juramento, furia o trauma.
    for (const p of alive()) {
      if (p === killer) continue;
      const lover = p.partner === v.id, dear = lover || (cfg.rel && R[p.id][v.id] >= 60);
      if (!dear) continue;
      if (killer && killer.alive && !p.vow && (lover || has(p, "vengeful") || Math.random() < 0.4)) {
        p.vow = { t: killer.id }; p.vowFor = v.id; p.goal = { t: "revenge", x: v.id };
        lpush([p, killer], LF.MT2.vow, "vow", { must: true, x: v.id });
      }
      if (lover || has(p, "aggressive") || has(p, "vengeful") ? Math.random() < 0.6 : Math.random() < 0.2) { p.fury = 2; lpush([p], LF.LT.fury, "fury", { pri: 2, x: v.id }); }
      if (lover && Math.random() < 0.55) { p.trauma = v.id; earn(p, "traumatized", { x: v.id }); }
    }
    if (MAP) lastDeaths.push({ v: v.id, z: v.z, r });
    noisy.add(v.z);
  }
  const noisy = new Set();

  // Cada fase: lo que viven por dentro, lo que recuerdan, el mundo, los grupos y el narrador.
  function lifeUpkeep(ph, dead) {
    if (!LF) return;
    noisy.clear();
    const WX = LF.WEATHER[W];
    // Tiempo
    for (const p of alive()) {
      if (WX.thirst && M.survival && cfg.survival) p.thirst = Math.max(0, p.thirst + WX.thirst);
      if (WX.hunger && M.survival && cfg.survival) p.hunger += WX.hunger;
    }
    if (WX.lightning && MAP && Math.random() < 0.25) {
      const v = pick(alive().filter((q) => ["mountain", "meadow", "desert", "lake"].includes(MAP.zones[q.z].bio) && !baseHere(q)));
      if (v) { if (Math.random() < 0.3 * lethalMul && alive().length > 2) lpush([v], LF.WT.lightning, "global", { die: true, must: true, wx: "storm", bolt: true }); else lpush([v], LF.WT.lightningMiss, "comic", { pri: 1, wx: "storm", bolt: true }); }
    }
    if (W === "moon" && Math.random() < 0.15) { const p = pick(alive()); if (p) lpush([p], LF.WT.moonMad, "comic", { pri: 0 }); }
    // Eventos propios del tiempo que hace.
    if (LF.WEATHER_EV && LF.WEATHER_EV[W]) {
      const tries = W === "sun" ? 1 : 2;
      for (let k = 0; k < tries; k++) {
        if (Math.random() > (W === "sun" ? 0.25 : 0.5)) continue;
        const outside = shuffle(alive().filter((q) => !baseHere(q)));
        const p = outside[0]; if (!p) break;
        const zb = MAP ? MAP.zones[p.z].bio : null;
        const opts = LF.WEATHER_EV[W].filter((e) => (!e.bio || !zb || e.bio.includes(zb)) && (e.n === 1 || zoneMates(p).length) && (e.fx !== "die" || alive().length > 3));
        if (!opts.length) continue;
        const tot = opts.reduce((s2, e) => s2 + e.w * (e.fx === "die" ? lethalMul : 1), 0); let x = Math.random() * tot, e = opts[0];
        for (const o of opts) { x -= o.w * (o.fx === "die" ? lethalMul : 1); if (x <= 0) { e = o; break; } }
        const q = e.n === 2 ? pick(zoneMates(p)) : null, ids = q ? [p, q] : [p];
        const o = { pri: e.fx === "die" ? 3 : 1, wx: W, z: MAP ? p.z : null };
        if (e.fx === "die") o.die = true, o.must = true;
        else if (e.fx === "wound") p.wounds = Math.min(3, p.wounds + 1);
        else if (e.fx === "water") { if (give(p, "water")) o.got = "water"; p.thirst = 0; }
        else if (e.fx === "food") { if (give(p, "food")) o.got = "food"; p.hunger = 0; }
        else if (e.fx === "up") moodBy(p, 8);
        else if (e.fx === "down") moodBy(p, -6);
        else if (e.fx === "bond" && q && cfg.rel) X.both(p, q, 15);
        else if (e.fx === "lose" && p.inv.length) { const it = p.inv.splice(ri(p.inv.length), 1)[0]; o.used = it; }
        else if (e.fx === "xp") X.lv(p, 1);
        else if (e.fx === "hide") moodBy(p, 4);
        lpush(ids, e.t, e.kind || (e.fx === "die" ? "global" : e.fx === "wound" ? "worse" : e.fx === "bond" ? "ally" : e.fx === "up" || e.fx === "water" || e.fx === "food" ? "lift" : "weather"), o);
      }
    }
    // Bestia legendaria
    if (beast && beast.alive && MAP) {
      if (Math.random() < 0.6) beast.z = pick(MAP.adj[beast.z]);
      const here = alive().filter((q) => q.z === beast.z && !baseHere(q));
      if (!beast.seen && here.length) { beast.seen = true; lpush(here.slice(0, 1), subX(LF.BT.appear, { es: beast.t.es.toLowerCase(), en: beast.t.en.toLowerCase() }), "myth", { must: true, z: beast.z }); }
      else if (here.length && Math.random() < 0.4) {
        const v = here.sort((a, b) => power(a) - power(b))[here.length > 1 && Math.random() < 0.3 ? here.length - 1 : 0];
        const brave = has(v, "strong") || v.plan === "hunter" || has(v, "veteran") || v.lv >= 6;
        if (brave && Math.random() < 0.35 + power(v) / 40) { beast.alive = false; X.lv(v, 2); v.fame.beast++; lpush([v], subX(LF.BT.slain, beastLabel()), "myth", { must: true, z: v.z, beastSlain: true }); }
        else if (Math.random() < 0.45 * lethalMul * (NARR.lethal || 1) && alive().length > 2) {
          beast.kills++; lpush([v], subX(LF.BT.kill, beastLabel()), "myth", { must: true, die: true, z: v.z });
          if (beast.kills >= 2 && !beast.name) { const nmb = pick(LF.BEAST_NAMES), zn = zname(beast.z); beast.name = { es: nmb.replace("{Z}", zn.es), en: nmb.replace("{Z}", zn.en).replace("el Viejo Tuerto", "Old One-Eye").replace("la Bestia de", "the Beast of") }; lpush(here.filter((q) => q !== v).slice(0, 1).length ? here.filter((q) => q !== v).slice(0, 1) : [pick(alive())], subX(LF.BT.named, beast.name), "myth", { must: true }); }
        } else if (Math.random() < 0.5) { v.wounds = Math.min(3, v.wounds + 1); lpush([v], subX(LF.BT.hurt, beastLabel()), "myth", { pri: 2, z: v.z }); }
        else lpush([v], subX(LF.BT.flee, beastLabel()), "escape", { pri: 1, z: v.z });
      }
    }
    // Personas
    for (const p of shuffle(alive())) {
      if (p.fury > 0) p.fury--;
      const mates = zoneMates(p);
      // Gustos, miedos y manías
      if (Math.random() < 0.05 && matchSpot(LF.LIKES[p.like], p)) { moodBy(p, 8); lpush([p], subX(LF.LT.likeHit, LF.LIKES[p.like]), "lift", { pri: 0 }); }
      else if (Math.random() < 0.05 && fearHere(p)) { moodBy(p, -8); lpush([p], subX(Math.random() < 0.35 ? LF.LT.fearComic : LF.LT.fearHit, LF.FEARS[p.fear]), Math.random() < 0.35 ? "comic" : "worse", { pri: 0 }); }
      else if (Math.random() < 0.012) lpush([p], subX(LF.LT.quirk, LF.QUIRKS[p.quirk]), "comic", { pri: 0 });
      // Estrés por ir contra sí mismo
      if (p.stress >= 3) {
        p.stress = 0; moodBy(p, -20);
        const confess = Math.random() < 0.33 && p.secrets.length;
        lpush([p], LF.LT.stress, "worse", { pri: 2 });
        if (confess) { const sc = p.secrets.shift(); p.exposed = sc; for (const q of alive()) if (q !== p && cfg.rel) X.add(q, p, -15); }
      }
      // Pánico
      if (MAP && p.plan !== "hunter" && p.plan !== "endgame") {
        const foes = mates.filter((q) => canFight(p, q)).length, pals = mates.filter((q) => sameSide(p, q)).length;
        if (foes >= 3 && !pals && Math.random() < (has(p, "cowardly") ? 0.3 : 0.12)) { p.z = pick(MAP.adj[p.z]); lpush([p], LF.LT.panic, "escape", { pri: 1 }); }
      }
      // Pesadillas
      if (has(p, "traumatized") && p.trauma != null && Math.random() < 0.06) lpush([p], LF.LT.nightmare.map((t) => ({ es: t.es.replace("{B}", P[p.trauma].name), en: t.en.replace("{B}", P[p.trauma].name) })), "worse", { pri: 0 });
      // Rasgos ganados
      if (p.kills >= 3) earn(p, "veteran");
      if (p.fame.saves >= 2) { if (!has(p, "hero")) for (const q of alive()) if (q !== p && cfg.rel) X.add(q, p, 8); earn(p, "hero"); }
      if (p.fame.betray >= 2 || p.kills >= 6) { if (!has(p, "ruthless")) for (const q of alive()) if (q !== p && cfg.rel) X.add(q, p, -10); earn(p, "ruthless"); }
      if (p.fame.escapes >= 3) earn(p, "survivor");
      // Apodos
      const g = p.gender === "f" ? "f" : "m", N = LF.NICKS;
      const nk = p.fame.beast ? "beast" : p.fame.kills >= 3 ? "killer" : p.fame.betray >= 2 ? "traitor" : p.fame.saves >= 2 ? "saver" : p.fame.escapes >= 3 ? "escape" : p.fame.tames >= 2 || (p.pet && PETS[p.pet.t] && PETS[p.pet.t].myth) ? "tamer" : p.fame.comic >= 3 ? "comic" : null;
      if (nk && (!p.nick || (nk === "beast" && p.nickK !== "beast"))) {
        const [es, en] = pick(N[nk][g]);
        const zn = MAP ? zname(p.z) : null;
        p.nick = nk === "killer" && zn ? { es: es + " de " + zn.es, en: en + " of " + zn.en } : { es, en }; p.nickK = nk;
        lpush([p], subX(LF.MT2.nickname, p.nick), "nick", { must: true, nick: true });
      }
      // Arma con nombre
      if (p.kills >= 3 && !p.wname && M.items) {
        const best = p.inv.filter((i) => M.items[i] && M.items[i].pow).sort((a, b) => M.items[b].pow - M.items[a].pow)[0];
        if (best) { p.wname = { it: best, n: pick(LF.WEAPON_NAMES) }; lpush([p], subX(LF.MT2.weaponName, p.wname.n), "nick", { pri: 2 }); }
      }
      // Deuda de vida
      if (p.debt != null && P[p.debt].alive) {
        const s2 = P[p.debt];
        if ((!MAP || s2.z === p.z) && ((s2.hunger >= 2 && p.inv.includes("food")) || Math.random() < 0.06)) {
          if (s2.hunger >= 2 && p.inv.includes("food")) { p.inv.splice(p.inv.indexOf("food"), 1); s2.hunger = 0; }
          if (cfg.rel) X.both(p, s2, 15); p.debt = null; lpush([p, s2], LF.MT2.debtPay, "relief", { pri: 2 });
        }
      }
      // Volver donde cayó alguien querido
      if (MAP) for (const d of P) if (!d.alive && d.deathZ === p.z && !p.mourned.has(d.id) && (p.partner === d.id || R[p.id][d.id] >= 60) && Math.random() < 0.3) { p.mourned.add(d.id); lpush([p], LF.MT2.placeMourn, "mourn", { pri: 1, x: d.id }); break; }
      // Secretos: descubrir
      for (const q of mates) for (const sc of q.secrets) {
        if (p.knows.some((k) => k.who === q.id && k.t === sc.t)) continue;
        if (Math.random() < 0.05 * (has(p, "cunning") ? 2 : 1) * (has(p, "wise") ? 1.5 : 1)) { p.knows.push({ who: q.id, t: sc.t }); lpush([p, q], subX(LF.MT2.discover, LF.SECRETS[sc.t]), "secret", { pri: 2 }); }
      }
      // Qué hacer con lo que sabe
      if (p.knows.length && Math.random() < 0.3) {
        const k = p.knows.shift(), q = P[k.who];
        if (q.alive && (!MAP || q.z === p.z)) {
          const st = LF.SECRETS[k.t];
          if ((has(p, "ambitious") || has(p, "cunning") || has(p, "treacherous") || has(p, "aggressive")) && q.inv.length) { const it = q.inv[ri(q.inv.length)]; X.take(q, p, it); if (cfg.rel) X.add(q, p, -35); lpush([p, q], subX(LF.MT2.blackmail, st), "secret", { pri: 2, stolen: it }); }
          else if (has(p, "kind") || has(p, "loyal") || has(p, "vengeful") || R[p.id][q.id] < 0) { for (const o of alive()) if (o !== q && cfg.rel) X.add(o, q, -25); q.exposed = k; q.secrets = q.secrets.filter((s3) => s3.t !== k.t); lpush([p, q], subX(LF.MT2.expose, st), "secret", { pri: 3, must: true }); }
          else { q.debt = p.id; if (cfg.rel) X.add(q, p, 10); lpush([p, q], subX(LF.MT2.silence, st), "secret", { pri: 1 }); }
        }
      }
      // Rumores
      if ((has(p, "cunning") || has(p, "treacherous")) && mates.length && Math.random() < 0.03) {
        const q = pick(alive().filter((o) => o !== p && !sameSide(o, p)));
        if (q) { for (const l of mates) if (l !== q && cfg.rel) X.add(l, q, -20); lpush([p, q], LF.MT2.rumor, "secret", { pri: 1 }); }
      }
      // Lugares especiales
      const sp = MAP && MAP.zones[p.z].special;
      if (sp && !p.visited.has(p.z) && Math.random() < 0.4) {
        p.visited.add(p.z);
        const k = sp.k;
        if (k === "temple") { moodBy(p, 25); p.stress = 0; lpush([p], LF.PT.temple, "place", { pri: 2 }); }
        else if (k === "spring") { p.wounds = 0; p.woundAge = 0; if (p.ill) { for (const a of arcs) if (!a.done && a.type === "illness" && a.ids[0] === p.id) { a.done = true; if (ARCS.illness.onEnd) ARCS.illness.onEnd([p], a); } p.ill = 0; } lpush([p], LF.PT.spring, "place", { pri: 2 }); }
        else if (k === "tower") { X.lv(p, 1); lpush([p], LF.PT.tower, "place", { pri: 1 }); }
        else if (k === "vault") {
          if (!sp.used) { sp.used = true; const it = M.items && CO ? pick(CO.SPECIAL_IDS.filter((i) => M.items[i])) : null; if (it) give(p, it); else X.lv(p, 2); lpush([p], LF.PT.vault, "place", { must: true, got: it }); }
          else lpush([p], LF.PT.vaultEmpty, "comic", { pri: 0 });
        } else if (k === "shrine") {
          if (Math.random() < 0.5) { const it = M.items && CO ? pick(CO.SPECIAL_IDS.filter((i) => M.items[i])) : null; if (it) give(p, it); else X.lv(p, 1); lpush([p], LF.PT.shrineGift, "place", { pri: 2, got: it }); }
          else { if (ARCS.curse) X.startArc("curse", [p]); moodBy(p, -10); lpush([p], LF.PT.shrine, "worse", { pri: 2 }); }
        } else if (k === "bunker" && !sp.used) { sp.used = true; give(p, "food"); give(p, "water"); if (M.pack) give(p, pick(M.pack)); lpush([p], LF.PT.bunker, "place", { must: true }); }
      }
      // Objetivo cumplido
      if (!p.goalDone && p.goal) {
        const gl = p.goal.t;
        const ok = p.goalDoneNow || (gl === "glory" && p.nick) || (gl === "love" && p.partner != null) || (gl === "wealth" && CO && p.inv.some((i) => CO.SPECIAL_IDS.includes(i))) || (gl === "beast" && p.pet);
        if (ok) { p.goalDone = true; moodBy(p, 15); lpush([p], subX(LF.LT.goalDone, goalText(p)), "goal", { must: true }); }
      }
    }
    // Funerales
    for (const d of lastDeaths.filter((x) => r - x.r <= 1 && !x.done)) {
      const mourners = alive().filter((q) => (!MAP || q.z === d.z) && (q.partner === d.v || R[q.id][d.v] >= 40 || (P[d.v].al != null && q.al === P[d.v].al)));
      if (mourners.length && Math.random() < 0.45) {
        d.done = true;
        if (mourners.length >= 2) { if (cfg.rel) X.both(mourners[0], mourners[1], 12); lpush(mourners.slice(0, 2), LF.LT.funeral, "mourn", { pri: 2, x: d.v, z: d.z }); }
        else lpush([mourners[0]], LF.LT.burial, "mourn", { pri: 1, x: d.v, z: d.z });
      }
    }
    // Grupos: tribus, líderes, golpes, exilios, juicios, treguas y trueques
    for (const [id] of [...tribes]) if (!alls.has(id)) { tribes.delete(id); leaders.delete(id); }
    for (const [id, set] of alls) {
      const mem = [...set].map((i) => P[i]).filter((q) => q.alive);
      if (mem.length < 2) continue;
      const score = (q) => q.lv + (has(q, "charismatic") ? 3 : 0) + (has(q, "hero") ? 2 : 0) + (has(q, "strong") ? 1 : 0);
      let lead = leaders.get(id); if (lead == null || !P[lead].alive || P[lead].al !== id) { lead = mem.sort((a, b) => score(b) - score(a))[0].id; leaders.set(id, lead); }
      if ((mem.length >= 3 || (mem.length >= 2 && r >= 4)) && !tribes.has(id) && Math.random() < (mem.length >= 3 ? 0.35 : 0.08)) {
        const [a1, a2] = pick(LF.TRIBE_A), [b1, b2] = pick(LF.TRIBE_B); const tn = { es: `${a1} ${b1}`, en: `${a2} ${b2}` }; tribes.set(id, tn);
        lpush([P[lead], mem.find((q) => q.id !== lead)], subX(LF.GT.tribe, tn), "tribe", { must: true, al: id });
      }
      const tn = tribes.get(id) || { es: "el grupo", en: "the group" };
      // Golpe
      const rival = mem.find((q) => q.id !== lead && (has(q, "ambitious") || has(q, "treacherous")) && power(q) > power(P[lead]) + 2);
      if (rival && Math.random() < 0.1) { if (cfg.rel) X.add(P[lead], rival, -40); leaders.set(id, rival.id); lpush([rival, P[lead]], subX(LF.GT.coup, tn), "tribe", { pri: 3 }); }
      // Juicio o exilio
      if (mem.length >= 3) {
        const accused = mem.find((q) => q.exposed && (q.exposed.t === "betray" || q.exposed.t === "theft" || q.exposed.t === "hoard"));
        if (accused) {
          const others = mem.filter((q) => q !== accused), avg = others.reduce((s3, q) => s3 + R[q.id][accused.id], 0) / others.length;
          accused.exposed = null;
          if (avg > 10) lpush([accused, others[0]], subX(LF.GT.trialForgive, tn), "trial", { must: true });
          else if (avg > -40 || alive().length <= 2) { accused.inv.length = 0; leave(accused); lpush([accused], subX(LF.GT.trialPunish, tn), "trial", { must: true, broke: true }); }
          else lpush([accused], subX(LF.GT.trialExecute, tn), "trial", { must: true, die: true });
        } else {
          const out = mem.find((q) => q.id !== lead && mem.filter((o) => o !== q).reduce((s3, o) => s3 + R[o.id][q.id], 0) / (mem.length - 1) < -25);
          if (out && Math.random() < 0.3) { leave(out); out.mem.push({ t: "betrayed", b: lead, x: null, at: steps.length, done: false }); lpush([out], subX(LF.GT.exile, tn), "trial", { must: true, broke: true }); }
        }
      }
    }
    if (!TEAMS && MAP) {
      const ls = [...leaders].filter(([id, l]) => alls.has(id) && P[l].alive);
      for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) {
        const a = P[ls[i][1]], b = P[ls[j][1]];
        if (a.z !== b.z || truced(a, b) || Math.random() > 0.1) continue;
        if (X.avg(a, b) > -20) { truces.set(pk(a.al, b.al), r + 2); lpush([a, b], LF.GT.truce, "peace", { pri: 2 }); }
        else if (a.inv.includes("food") && b.inv.length) { X.take(a, b, "food"); const it = b.inv.find((x2) => x2 !== "food"); if (it) X.take(b, a, it); lpush([a, b], LF.GT.trade, "relief", { pri: 1 }); }
      }
    }
    // Exclusivos de cada universo
    if (!M.houses && !M.zombies && Math.random() < 0.15) {
      const aud = (q) => q.fame.kills * 2 + q.fame.escapes + q.fame.comic + q.fame.tames * 2 + q.fame.saves * 2 + (q.partner != null ? 2 : 0);
      const fav = alive().filter((q) => r - q.lastSponsor >= 2).sort((a, b) => aud(b) - aud(a))[0];
      if (fav && aud(fav) >= 2 && M.pack) { fav.lastSponsor = r; const it = pick(M.pack); give(fav, it); lpush([fav], LF.GT.sponsor, "find", { pri: 2, got: it }); }
    }
    if (M.houses) {
      const p = pick(alive());
      if (p && Math.random() < 0.06 && H[p.g].wealth >= 40) { X.stat(p, "wealth", -15); X.stat(p, "army", 10); lpush([p], LF.GT.mercs, "war", { pri: 2 }); }
      else if (p && Math.random() < 0.06 && H[p.g].wealth < 18 && X.loseLand(p)) { X.stat(p, "army", -5); lpush([p], LF.GT.revolt, "war", { pri: 2 }); }
      else if (p && Math.random() < 0.04) { const q = alive().find((o) => o !== p && o.g === p.g); if (q) { X.lv(q, 1); if (cfg.rel) X.add(q, p, 15); lpush([p, q], LF.GT.council, "ally", { pri: 1 }); } }
    }
    if (M.zombies) {
      for (const p of alive()) {
        if (p.bitten && !p.biteHidden && zoneMates(p).some((q) => sameSide(p, q)) && Math.random() < 0.5) { p.biteHidden = true; addSecret(p, "bitten"); lpush([p], LF.GT.hideBite, "secret", { pri: 2 }); }
        else if (p.biteHidden && p.bitten) {
          const q = zoneMates(p).find((o) => sameSide(p, o));
          if (q && Math.random() < 0.3) {
            p.biteHidden = false; lpush([p, q], LF.GT.biteFound, "secret", { must: true });
            if (R[q.id][p.id] >= 50 || has(q, "kind")) { leave(p); lpush([p, q], LF.GT.biteMercy, "mourn", { must: true }); }
            else if (alive().length > 2) lpush([p, q], LF.GT.biteEnd, "betray", { must: true, die: true, killer: q, noRise: true });
          }
        }
      }
      if (MAP && Math.random() < 0.06) {
        const p = pick(alive().filter((q) => ["city", "suburb"].includes(MAP.zones[q.z].bio)));
        if (p) { if ((has(p, "ambitious") || has(p, "treacherous")) && Math.random() < 0.4) { moodBy(p, 5); lpush([p], LF.GT.raidersJoin, "betray", { pri: 1 }); } else { const lost = p.inv.filter((i) => i === "food" || i === "water").slice(0, 2); for (const it of lost) p.inv.splice(p.inv.indexOf(it), 1); lpush([p], LF.GT.raiders, "worse", { pri: 1, used: lost[0] }); } }
      }
      if (MAP && Math.random() < 0.03) { const p = pick(alive()); if (p) lpush([p], LF.GT.radio, "find", { pri: 0, z: ri(MAP.zones.length) }); }
    }
    // Narrador: ritmo
    if (NARR.cruel && ++sinceCruel >= 3) {
      const top = alive().slice().sort((a, b) => b.kills - a.kills || b.lv - a.lv)[0];
      if (top && top.kills >= 2 && alive().length > 3) { sinceCruel = 0; top.wounds = Math.min(3, top.wounds + 1); lpush([top], LF.NT.cruel, "worse", { pri: 2 }); }
    }
    lflush(ph, dead);
  }
  function goalText(p) {
    const g = LF.GOALS[p.goal.t]; if (!g) return "";
    const xn = p.goal.x != null ? P[p.goal.x].name : "";
    const lo = (t) => t.charAt(0).toLowerCase() + t.slice(1);
    return { es: lo(g.es.replace("$X", xn)), en: lo(g.en.replace("$X", xn)) };
  }
  function lflush(ph, dead) {
    const must = LQ.filter((e) => e.must), rest = LQ.filter((e) => !e.must).sort((a, b) => b.pri - a.pri).slice(0, 4);
    const keep = new Set([...must, ...rest]);
    for (const e of LQ) {
      if (!keep.has(e) || over()) continue;
      const ids = e.ids.filter(Boolean);
      if (!ids.length || ids.some((q) => !q.alive)) continue;
      if (e.die && alive().length <= 2) continue;
      const ev = cur = base(ids, e.text);
      ev.kind = e.kind; if (MAP) ev.z = e.z != null ? e.z : ids[0].z;
      if (e.x != null) ev.x = e.x;
      if (e.got) ev.got.push(e.got); if (e.used) ev.used.push(e.used); if (e.stolen) ev.stolen.push(e.stolen);
      if (e.earned) ev.earned = [ids[0].id, e.earned];
      if (e.nick) ev.nick = [ids[0].id, ids[0].nick];
      if (e.beastSlain) ev.beastSlain = ids[0].id;
      if (e.broke) ev.broke = true;
      if (e.al != null) ev.tribe = [e.al, tribes.get(e.al)];
      if (e.wx) ev.wx = e.wx;
      if (e.bolt) ev.bolt = true;
      if (e.die) { ev.noRise = !!e.noRise; kill(ids[0], e.killer || null, ph, ev, dead); if (e.killer) e.killer.kills++; }
      steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null;
    }
    LQ.length = 0;
  }
  // Al final de cada fase: el ritmo del narrador para la siguiente.
  function paceAfter(nDead) {
    if (!LF) return;
    if (NARR.chaos) { pace = 0.5 + Math.random() * 1.3; return; }
    quiet = nDead ? 0 : quiet + 1;
    const heavy = nDead >= Math.max(3, alive().length / 4);
    pace = heavy ? 0.6 : quiet >= 2 ? 1.6 : 1;
  }

  // ---- historias que duran varios días ----
  // Cada fase: pueden empezar historias nuevas (según lo que esté pasando) y las abiertas avanzan
  // un paso; cada paso es un evento y el final depende de lo que haya ocurrido entre medias.
  function arcUpkeep(ph, dead) {
    const types = Object.keys(ARCS);
    if (!types.length) return;
    const ctx = {
      X, M, MAP, cfg, lethal: lethalMul, round: r,
      has, pick, rnd: Math.random, R: (a, b) => R[a.id][b.id],
      alive, near: (p) => alive().filter((q) => q !== p && (!MAP || q.z === p.z)),
      sameSide, canFight, mood: moodBy, give, power, leave, zones: MAP ? MAP.zones.length : 0, house: (p) => H[p.g],
      start: (type, ps, data) => X.startArc(type, ps, data)
    };
    // 1) Historias nuevas (como mucho dos por fase, con un tope de historias abiertas).
    let started = 0;
    if (arcs.filter((a) => !a.done).length < Math.max(3, alive().length / 3))
      for (const type of shuffle(types)) {
        if (started >= 2) break;
        const A = ARCS[type];
        if (!A.spawn || (A.modes && !A.modes.includes(M.id))) continue;
        const ps = A.spawn(ctx);
        if (ps && X.startArc(type, ps.ps || ps, ps.data || {})) started++;
      }
    // 2) Avanzan las abiertas.
    let shown = 0;
    for (const arc of shuffle(arcs.filter((a) => !a.done))) {
      if (over() || shown >= 4) break;
      const A = ARCS[arc.type], ps = arc.ids.map((i) => P[i]);
      if (!ps[0].alive || (A.needAll && ps.some((p) => !p.alive))) { arc.done = true; if (A.onEnd) A.onEnd(ps, arc); continue; }
      if (--arc.wait > 0) continue;
      const out = A.step(arc, ps, ctx);
      if (!out) { arc.done = true; if (A.onEnd) A.onEnd(ps, arc); continue; }
      arc.step++;
      const ev = cur = base((out.ids || [ps[0]]).filter((p) => p.alive || (out.kill || []).includes(p)), out.text);
      ev.kind = out.kind || "arc"; ev.arc = arc.type; if (MAP) ev.z = ps[0].z; if (out.x != null) ev.x = out.x.id ?? out.x;
      if (out.fx) out.fx(X, ev);
      for (const v of out.kill || []) if (v.alive && alive().length > 1 && !over()) { kill(v, out.killer || null, ph, ev, dead); if (out.killer) out.killer.kills++; if (!ev.ids.includes(v.id)) ev.ids.push(v.id); }
      steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; shown++;
      if (out.end) { arc.done = true; if (A.onEnd) A.onEnd(ps, arc); } else arc.wait = out.wait || 1 + ri(2);
    }
  }

  // ---- política entre casas ----
  // Empiezan en paz; cada estación puede estallar una guerra o firmarse un pacto.
  function houseDiplomacy(ph) {
    if (!M.houses || !M.warText || ph.gather) return;
    const hs = [...new Set(alive().map((p) => p.g))];
    if (hs.length < 2) return;
    const lead = (g) => alive().filter((p) => p.g === g).sort((a, b) => b.lv - a.lv)[0];
    const pairs = [];
    for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) if (!HS.get(pk(hs[i], hs[j]))) pairs.push([hs[i], hs[j]]);
    const wars = [...HS.values()].filter((v) => v === "war").length;
    const push = (a, b, text, kind) => { const ev = cur = base([a, b], text); ev.kind = kind; if (MAP) ev.z = a.z; X.setHs(a, b, kind === "war" ? "war" : "ally"); steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; };
    if (pairs.length && Math.random() < (wars === 0 ? 0.6 : wars < hs.length / 2 ? 0.3 : 0.1)) {
      // La guerra estalla antes entre casas que se llevan mal o donde una es mucho más fuerte.
      const sc = ([g1, g2]) => { const a = lead(g1), b = lead(g2); return 1 + Math.max(0, -X.avg(a, b)) / 20 + Math.abs(H[g1].army - H[g2].army) / 30; };
      const [g1, g2] = weighted(pairs, sc)[0];
      const [a, b] = H[g1].army >= H[g2].army ? [lead(g1), lead(g2)] : [lead(g2), lead(g1)];
      push(a, b, pick(M.warText), "war");
    } else if (pairs.length && hs.length > 2 && Math.random() < 0.2) {
      const [g1, g2] = pick(pairs);
      push(lead(g1), lead(g2), pick(M.allyText), "ally");
    }
  }

  // ---- territorios de las casas ----
  // Cada estación: rentas por las tierras; ocupar tierras sin señor o del enemigo en guerra
  // (si no hay nadie de la otra casa defendiéndolas); las casas caídas dejan sus tierras sin señor.
  function territoryUpkeep(ph) {
    if (!M.territory || !MAP || !M.landText) return;
    const LT = M.landText;
    const push = (ids, text, z) => { const ev = cur; ev.ids = ids.map((p) => p.id); ev.t = text; ev.kind = "land"; ev.z = z; steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; };
    const live = new Set(alive().map((p) => p.g));
    // Casas extinguidas: sus tierras quedan sin señor.
    for (let z = 0; z < terr.length; z++) if (terr[z] >= 0 && !live.has(terr[z])) terr[z] = -1;
    if (ph.id === "c") for (const g of live) { H[g].wealth = clamp(H[g].wealth + Math.round(landsOf(g) * 0.8), 0, 100); H[g].army = clamp(H[g].army + Math.round(landsOf(g) * 0.4), 0, 100); }
    let shown = 0;
    for (const z of shuffle([...new Set(alive().map((p) => p.z))])) {
      const here = alive().filter((p) => p.z === z), gs = [...new Set(here.map((p) => p.g))];
      if (gs.length !== 1) continue; // disputada: nadie la toma sin luchar
      const g = gs[0], o = terr[z], who = here.sort((a, b) => b.lv - a.lv)[0];
      if (o === g) continue;
      if (o === -1 && Math.random() < 0.45) { cur = base([], LT.claim); setOwner(z, g); if (shown++ < 2) push([who], LT.claim, z); else cur = null; }
      else if (o >= 0 && HS.get(pk(g, o)) === "war" && Math.random() < 0.55) {
        const castle = bases.find((b) => b.castle && b.alive && b.z === z);
        if (castle) continue; // los castillos solo caen por asedio
        cur = base([], LT.conquer); setOwner(z, g); X.stat(who, "army", 2);
        const ev = cur; ev.hb = o;
        if (shown++ < 3) push([who], LT.conquer, z); else cur = null;
      }
    }
  }

  // ---- batallas entre ejércitos ----
  // Cuando dos casas en guerra coinciden en una zona, sus ejércitos chocan: presentación,
  // resultado con bajas de ejército y de personajes, y la zona (o el castillo) cambia de manos.
  function battles(ph, dead) {
    if (!M.houses || !MAP || !M.battleText || ph.id !== "w") return;
    const BT = M.battleText;
    let n = 0;
    for (const z of shuffle([...new Set(alive().map((p) => p.z))])) {
      if (n >= 2 || over()) break;
      const here = alive().filter((p) => p.z === z), gs = [...new Set(here.map((p) => p.g))];
      const pairs = [];
      for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) if (HS.get(pk(gs[i], gs[j])) === "war") pairs.push([gs[i], gs[j]]);
      if (!pairs.length || Math.random() > 0.8) continue;
      n++;
      const [ga, gb] = pick(pairs), A = here.filter((p) => p.g === ga), B = here.filter((p) => p.g === gb);
      const castle = bases.find((b) => b.castle && b.alive && b.z === z);
      const pow = (g, ms) => H[g].army * 0.7 + ms.reduce((t, p) => t + power(p), 0) * 2.5 + (M.territory && terr[z] === g ? 8 : 0) + (castle && castle.color === g ? 15 : 0);
      const pa = pow(ga, A) * (0.75 + Math.random() * 0.5), pb = pow(gb, B) * (0.75 + Math.random() * 0.5);
      const [wg, lg, W, Lz] = pa >= pb ? [ga, gb, A, B] : [gb, ga, B, A];
      const lead = (ms) => ms.slice().sort((a, b) => b.lv - a.lv)[0];
      const before = [H[ga].army, H[gb].army];
      // 1) Los ejércitos se encuentran.
      let ev = cur = base([lead(A), lead(B)], pick(BT.intro)); ev.kind = "battle"; ev.z = z;
      ev.battle = { z, a: ga, b: gb, armyA: [before[0], before[0]], armyB: [before[1], before[1]], stage: "start" };
      steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null;
      // 2) El choque: bajas, muertes y conquista.
      const rout = Math.abs(pa - pb) > Math.max(pa, pb) * 0.35;
      H[lg].army = clamp(H[lg].army - (rout ? 22 : 12) - ri(8), 0, 100);
      H[wg].army = clamp(H[wg].army - (rout ? 3 : 7) - ri(5), 0, 100);
      ev = cur = base([lead(W), lead(Lz)], pick(rout ? BT.rout : BT.win)); ev.kind = "battle"; ev.z = z;
      ev.battle = { z, a: ga, b: gb, armyA: [before[0], H[ga].army], armyB: [before[1], H[gb].army], stage: "end", win: wg, rout };
      for (const p of W) X.lv(p, 1);
      const victims = Lz.filter(() => Math.random() < (rout ? 0.4 : 0.22)).slice(0, 2);
      for (const v of victims) if (!over() && alive().length > 2) { const k = lead(W); kill(v, k, ph, ev, dead); k.kills++; if (!ev.ids.includes(v.id)) ev.ids.push(v.id); }
      if (castle && castle.color === lg && rout) { castle.alive = false; ev.base = ["down", castle.id]; ev.battle.castle = true; }
      if (M.territory && terr[z] !== wg && !(castle && castle.alive && castle.color === lg)) setOwner(z, wg);
      // Los supervivientes del bando perdedor se retiran a una zona vecina.
      const back = MAP.adj[z].filter((x) => inStorm(x, 10) && (!M.territory || terr[x] === lg));
      if (back.length) { const to = pick(back); Lz.forEach((p) => { if (p.alive) p.z = to; }); }
      steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null;
    }
  }

  // ---- apocalipsis zombi ----
  // · Quien muere puede levantarse como caminante en la siguiente fase, salvo que su cadáver
  //   quede destruido o alguien cercano le dé el golpe de gracia.
  // · Los caminantes deambulan hacia donde hay gente y atacan: se les abate, muerden o devoran.
  // · Una mordedura acaba convirtiendo a quien la sufre, salvo amputación a tiempo.
  const ZT = M.zText || null;
  if (M.zombies && MAP) {
    const k = Math.max(3, Math.round(MAP.zones.length * 0.5));
    for (let i = 0; i < k; i++) walkers.push({ id: nextW++, z: ri(MAP.zones.length), of: null, alive: true });
  }
  function zombieUpkeep(ph, dead) {
    if (!M.zombies || !MAP || !ZT) return;
    const push = (ev) => { steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; };
    const mk = (ids, text, kind, z) => { const ev = cur = base(ids, text); ev.kind = kind; ev.z = z; return ev; };
    const turn = (p) => walkers.push({ id: nextW++, z: p.deathZ != null ? p.deathZ : p.z, of: p.id, alive: true });
    // 1) Cadáveres que se levantan (si nadie les da antes el golpe de gracia).
    for (const v of P) if (!v.alive && v.rise && !v.risen) {
      v.risen = true;
      const friend = alive().find((q) => q.z === v.deathZ && (sameSide(q, v) || R[q.id][v.id] >= 40));
      if (friend && Math.random() < 0.5) { const ev = mk([friend], ZT.mercy, "mercy", v.deathZ); ev.x = v.id; v.rise = false; push(ev); continue; }
      turn(v);
      const wit = alive().filter((q) => q.z === v.deathZ).slice(0, 3);
      const ev = mk(wit, wit.length ? ZT.riseSeen : ZT.rise, "rise", v.deathZ); ev.x = v.id;
      if (wit.length) wit.forEach((q) => { if (R[q.id][v.id] >= 40) moodBy(q, -12); });
      push(ev);
    }
    // 2) Mordidos: la fiebre avanza; amputación, golpe de gracia o transformación.
    for (const p of alive()) if (p.bitten && !over()) {
      p.bitten++;
      if (p.bitten === 2) { push(mk([p], ZT.fever, "worse", p.z)); continue; }
      // Muy rara vez, alguien supera la fiebre: es inmune.
      if (ZT.immune && Math.random() < 0.04) { p.bitten = 0; p.immune = true; X.lv(p, 2); push(mk([p], ZT.immune, "relief", p.z)); continue; }
      const near = alive().filter((q) => q !== p && q.z === p.z && (sameSide(q, p) || R[q.id][p.id] >= 30));
      const blade = near.find((q) => q.inv.includes("axe") || q.inv.includes("knife"));
      if (blade && Math.random() < 0.35) { p.bitten = 0; p.wounds = Math.min(3, p.wounds + 2); X.add(p, blade, 30); push(mk([blade, p], ZT.amputate, "relief", p.z)); continue; }
      if (alive().length <= 2 && !near.length) { p.bitten = 1; continue; } // no se decide la partida en una fiebre
      if (near.length && Math.random() < 0.5) {
        const ev = mk([near[0], p], ZT.mercyAlive, "mercy", p.z); ev.noRise = true;
        kill(p, null, ph, ev, dead); p.risen = true; push(ev); continue;
      }
      const ev = mk([p], ZT.turn, "rise", p.z); ev.noRise = true;
      kill(p, null, ph, ev, dead); p.risen = true; turn(p);
      for (const q of alive().filter((q) => q.z === p.z && q !== p)) { if (!ev.ids.includes(q.id) && ev.ids.length < 3) ev.ids.push(q.id); }
      push(ev);
    }
    // 3) Ataques de caminantes donde hay gente.
    for (const z of [...new Set(alive().map((p) => p.z))]) {
      if (over() || alive().length <= 2) break;
      const ws = wHere(z);
      if (!ws.length || Math.random() > Math.min(0.7, 0.16 * ws.length)) continue;
      const here = alive().filter((p) => p.z === z), v = pick(here);
      if (MAP.zones[z].comm && Math.random() < 0.6) { const ev = mk([v], ZT.commHold, "zkill", z); X.killWalkers(v, 2); push(ev); continue; }
      if (baseHere(v) && Math.random() < 0.7) { const ev = mk([v], ZT.baseHold, "escape", z); X.killWalkers(v, 1); push(ev); continue; }
      const friendW = ws.find((w) => w.of != null && (R[v.id][w.of] >= 40 || sameSide(v, P[w.of])));
      const pw = clamp(0.5 + power(v) * 0.03 - ws.length * 0.04 + (here.length > 1 ? 0.12 : 0) + (v.inv.some((i) => ["axe", "knife", "spear", "bow"].includes(i)) ? 0.08 : 0), 0.2, 0.9);
      const roll = Math.random();
      if (roll < pw) {
        let ev;
        if (friendW) { ev = mk([v], ZT.facesFriend, "mercy", z); ev.x = friendW.of; friendW.alive = false; ev.wk = 1; moodBy(v, -10); }
        else { const n = ws.length > 2 && roll < pw / 2 ? 2 + ri(2) : 1; ev = mk([v], n > 1 ? ZT.killMany : ZT.killOne, "zkill", z); X.killWalkers(v, n); }
        X.lv(v, 1); push(ev);
      } else if (roll < pw + (1 - pw) * 0.55) {
        const helper = here.find((q) => q !== v && (sameSide(q, v) || R[q.id][v.id] >= 30));
        if (helper && Math.random() < 0.4) { const ev = mk([helper, v], ZT.saved, "zkill", z); X.killWalkers(helper, 1); X.add(v, helper, 30); push(ev); continue; }
        const ev = mk([v], ZT.bitten, "bite", z); X.bite(v); v.wounds = Math.min(3, v.wounds + 1); push(ev);
      } else {
        const ev = mk([v], ZT.eaten, "eaten", z); ev.byWalker = true;
        kill(v, null, ph, ev, dead); push(ev);
      }
    }
    // 4) Los caminantes siguen el ruido y aparecen más.
    for (const w of walkers) if (w.alive && Math.random() < 0.4) {
      const nb = MAP.adj[w.z], withP = nb.filter((x) => alive().some((p) => p.z === x));
      w.z = withP.length && Math.random() < 0.6 ? pick(withP) : pick(nb);
    }
    if (walkers.filter((w) => w.alive).length < MAP.zones.length * (1.4 + r * 0.08)) for (let i = 0, n = 1 + ri(3) + Math.floor(r / 3); i < n; i++) walkers.push({ id: nextW++, z: ri(MAP.zones.length), of: null, alive: true });
  }

  // ---- final épico ----
  // Con dos bandos y poca gente, la partida se decide en un duelo o batalla final por golpes.
  const FIN = extra.finale || null;
  let finaleDone = false;
  const ev1 = (ids, text, kind, z) => { const ev = cur = base(ids, text); ev.kind = kind; if (MAP) ev.z = z != null ? z : ids[0].z; return ev; };
  // Fuera del mapa no hay tormenta: esos textos no se usan.
  const pickF = (list) => pick(MAP ? list : list.filter((t) => !/tormenta/.test(t.es)).length ? list.filter((t) => !/tormenta/.test(t.es)) : list);
  const push = (ev) => { steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; };
  function gather(list) {
    if (!MAP) return null;
    const c = { x: storm.cx, y: storm.cy };
    const z = list.map((p) => p.z).sort((a, b) => dist(zc(a), c) - dist(zc(b), c))[0];
    const moved = list.some((p) => p.z !== z);
    list.forEach((p) => { p.z = z; });
    if (moved && list.length === 2) push(ev1(list, FIN.stormGather, "travel", z));
    return z;
  }
  function introFor(a, b) {
    const lost = [...a.mem].reverse().find((m) => m.t === "lost" && m.b === b.id);
    if (lost) return [FIN.introRevenge, lost.x];
    if (allied(a, b) || (cfg.rel && X.avg(a, b) >= 40)) return [FIN.introAllies, null];
    if (cfg.rel && (X.memHas(a, "breakup", b) || X.memHas(b, "breakup", a))) return [FIN.introExes, null];
    if (cfg.rel && X.avg(a, b) <= -40) return [FIN.introRivals, null];
    return [FIN.intro, null];
  }
  // Duelo por golpes. Devuelve quién gana.
  function duel(a, b, ph, dead, o = {}) {
    if (!o.skipIntro) {
      const [txt, x] = introFor(a, b);
      const ev = ev1([a, b], pick(txt), "duel"); ev.x = x; push(ev);
      if (allied(a, b)) { leave(a); leave(b); const e = ev1([a, b], FIN.breakPact, "duel"); e.broke = true; push(e); }
    }
    // A veces alguien que quiere de verdad al otro se rinde.
    if (!o.noYield && cfg.rel && Math.random() < 0.12) {
      const y = [a, b].find((p) => (has(p, "kind") || has(p, "loyal")) && R[p.id][(p === a ? b : a).id] >= 50);
      if (y) { const w = y === a ? b : a; const ev = ev1([y, w], pickF(FIN.yield), "sacrifice"); kill(y, null, ph, ev, dead); X.mem(w, "sacrificed", { b: y }); push(ev); return w; }
    }
    let edge = 0; // >0 va ganando a
    const seen = new Set(), fresh = (list) => { const l = list.filter((t) => !seen.has(t)); const t = pick(l.length ? l : list); seen.add(t); return t; };
    const beats = 2 + ri(3);
    for (let i = 0; i < beats; i++) {
      const pa = Math.min(0.9, Math.max(0.1, winChance(a, b) + edge * 0.06));
      let w = Math.random() < pa ? a : b, l = w === a ? b : a;
      const behind = (w === a ? edge : -edge) <= -2;
      let text, ev;
      const tr = ["cunning", "strong", "lucky", "aggressive", "wise"].filter((t) => has(w, t));
      const it = M.items ? Object.keys(FIN.item).filter((k) => w.inv.includes(k) && !seen.has(FIN.item[k])) : [];
      if (has(l, "clumsy") && Math.random() < 0.25) text = FIN.trait.clumsy;
      if (!text && behind) text = fresh(FIN.comeback);
      if (!text && it.length && Math.random() < 0.5) {
        const k = pick(it); text = FIN.item[k]; seen.add(text);
        ev = ev1([w, l], text, "duel"); X.use(w, k);
        if (!["explosives", "flare", "poison"].includes(k)) give(w, k); // las armas no se gastan
        if (["explosives", "poison", "bow", "axe"].includes(k)) X.setWounds(l, 1);
      }
      const trs = tr.filter((t) => !seen.has(FIN.trait[t]));
      if (!text && trs.length && Math.random() < 0.35) { text = FIN.trait[pick(trs)]; seen.add(text); }
      if (!ev) {
        const wound = !text && Math.random() < 0.35;
        ev = ev1([w, l], text || fresh(wound ? FIN.beatWound : FIN.beat), "duel");
        if (wound) X.setWounds(l, 1);
      }
      edge += w === a ? 1 : -1;
      push(ev);
    }
    const pa = Math.min(0.92, Math.max(0.08, winChance(a, b) + edge * 0.08));
    const w = Math.random() < pa ? a : b, l = w === a ? b : a;
    const lost = [...w.mem].reverse().find((m) => m.t === "lost" && m.b === l.id);
    let text = o.finalText;
    if (!text) text = lost ? FIN.finalRevenge : Math.random() < 0.08 ? FIN.doubleKO : has(w, "kind") || (cfg.rel && R[w.id][l.id] >= 40) ? pick(FIN.finalMercy) : Math.random() < 0.2 ? pick(FIN.finalWords) : pick(FIN.final);
    const ev = ev1([w, l], text, "finale"); if (lost) { ev.x = lost.x; lost.done = true; }
    kill(l, w, ph, ev, dead); w.kills++;
    push(ev);
    return w;
  }
  function lovers(a, b, ph, dead) {
    push(ev1([a, b], FIN.loversIntro, "love"));
    const tr = (p) => has(p, "treacherous") ? 4 : has(p, "ambitious") ? 1.5 : has(p, "loyal") ? 0 : 0.5;
    const sac = (p) => (has(p, "kind") ? 2 : 1) * (has(p, "loyal") ? 2 : 1) * (has(p, "romantic") ? 1.5 : 1) * (has(p, "cowardly") ? 0.3 : 1) * (1 + (60 - p.mood) / 60);
    const rb = Math.random() * 10;
    const betrayer = rb < tr(a) ? a : rb < tr(a) + tr(b) ? b : null;
    if (betrayer) {
      const v = betrayer === a ? b : a;
      const ev = ev1([betrayer, v], pick(FIN.loversBetray), "betray");
      kill(v, betrayer, ph, ev, dead); betrayer.kills++; push(ev); return;
    }
    if (Math.random() < 0.7) {
      const s1 = Math.random() * (sac(a) + sac(b)) < sac(a) ? a : b, w = s1 === a ? b : a;
      const ev = ev1([s1, w], pickF(FIN.loversSacrifice), "sacrifice");
      kill(s1, null, ph, ev, dead); X.mem(w, "sacrificed", { b: s1 }); push(ev); return;
    }
    push(ev1([a, b], FIN.loversDuel, "heartbreak"));
    a.partner = b.partner = null;
    duel(a, b, ph, dead, { skipIntro: true, noYield: true, finalText: FIN.loversFinal });
  }
  function finale(ph, dead) {
    if (!FIN || finaleDone || over()) return;
    const al = alive();
    const sides = [];
    // Bandos: une a quien sea del mismo bando que cualquiera del grupo (aliados de aliados también).
    for (const p of al) {
      const hit = sides.filter((x) => x.some((q) => sameSide(q, p)));
      const merged = [p, ...hit.flat()];
      for (const h of hit) sides.splice(sides.indexOf(h), 1);
      sides.push(merged);
    }
    const two = al.length === 2;
    if (!(two || (TEAMS && sides.length === 2 && al.length <= 4))) return;
    finaleDone = true;
    const lov = two && al[0].partner === al[1].id;
    steps.push({ type: "phase", t: lov ? FIN.titleLovers : two ? FIN.title : FIN.titleBattle, ph: "duel", left: al.length, s: snap() });
    gather(al);
    if (lov) { lovers(al[0], al[1], ph, dead); return true; }
    if (two) { duel(al[0], al[1], ph, dead); return true; }
    // Batalla por equipos: caen de uno en uno hasta que queda un duelo.
    const [A, B] = sides;
    const e0 = ev1([A[0], B[0]], FIN.battleIntro, "war"); push(e0);
    while (!over()) {
      const sa = A.filter((p) => p.alive), sb = B.filter((p) => p.alive);
      if (!sa.length || !sb.length) break; // quedan casas aliadas entre sí: la partida sigue
      if (sa.length === 1 && sb.length === 1) { duel(sa[0], sb[0], ph, dead, { noYield: true }); break; }
      const a = pick(sa), b = pick(sb);
      const w = Math.random() < winChance(a, b) ? a : b, l = w === a ? b : a;
      const mates = (w === a ? sa : sb).filter((p) => p !== w), guard = (l === a ? sa : sb).filter((p) => p !== l);
      let ev;
      if (guard.length && Math.random() < 0.2) { const g = pick(guard); ev = ev1([w, l, g], FIN.battleSave, "finale"); kill(g, w, ph, ev, dead); }
      else if (mates.length && Math.random() < 0.35) { ev = ev1([w, l, pick(mates)], FIN.battleTwo, "finale"); kill(l, w, ph, ev, dead); }
      else { ev = ev1([w, l], pick(FIN.battleKill), "finale"); kill(l, w, ph, ev, dead); }
      w.kills++;
      push(ev);
    }
    return true;
  }

  // Variedad: cada evento recuerda cuándo salió. En la misma fase casi no se repite,
  // en los días siguientes sale menos, y cuanto más ha salido en la partida, menos probable es.
  const usedT = new Map();
  let phaseNo = 0;
  const fresh = (t) => {
    const u = usedT.get(t);
    if (!u) return 1;
    if (u.ph === phaseNo) return 0.03;
    return (r - u.r <= 1 ? 0.25 : r - u.r <= 2 ? 0.55 : 1) / (1 + 0.4 * u.n);
  };
  const markUsed = (t) => { const u = usedT.get(t) || { n: 0 }; usedT.set(t, { ph: phaseNo, r, n: u.n + 1 }); };

  initLife();
  let r = 0, firstPhase = true;
  const pending = [];
  while (!over() && r < 60) {
    r++; newWeather();
    for (const ph of M.phases(r, alive().length)) {
      phaseNo++; curPh = ph;
      if (over()) break;
      steps.push({ type: "phase", t: ph.t, ph: ph.id, left: alive().length, s: snap(), w: LF ? W : null });
      forceRupture();
      const dead = [];
      if (!ph.gather && ph.id !== "b") houseDiplomacy(ph);
      if (!firstPhase && !ph.gather) {
        moveAll();
        // Tras marchar, los ejércitos enemigos que coinciden chocan y se reparten las tierras.
        if (ph.id !== "b" && !over()) { battles(ph, dead); territoryUpkeep(ph); }
        zombieUpkeep(ph, dead); upkeep(ph, dead); if (!over()) compUpkeep(ph, dead); if (!over()) lifeUpkeep(ph, dead); if (!over()) arcUpkeep(ph, dead); globalEvent(ph, dead, r); finale(ph, dead);
      }
      // Una reunión (la boda): todo el mundo acude al mismo sitio y después vuelve a casa.
      const homes = new Map();
      if (ph.gather && MAP) {
        const cs = bases.filter((b) => b.castle && b.alive && inStorm(b.z, 20));
        const z = cs.length ? pick(cs).z : alive()[0].z;
        for (const p of alive()) { homes.set(p, p.z); p.z = z; }
        if (M.gatherText) { const ev = cur = base(alive().slice(0, 4), M.gatherText); ev.kind = "travel"; ev.z = z; steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; }
      }
      firstPhase = false;
      const lethal = Math.min(0.92, (ph.l + (r - 1) * M.ramp) * lethalMul * (LF ? pace * (NARR.lethal || 1) * (WMUL().lethal || 1) : 1));
      let pool = shuffle(alive());
      while (pool.length && !over()) {
        // En cuanto quedan dos bandos y poca gente, empieza el final (salvo en la primera fase).
        if (!firstPhase && finale(ph, dead)) break;
        const a = pool[0], nAlive = alive().length;
        // En el mapa solo pueden interactuar quienes comparten zona.
        const near = MAP && !ph.gather ? pool.filter((p) => p.z === a.z) : pool;
        // Casas en el mapa: la diplomacia y las intrigas sin violencia llegan por cuervo; lo físico, solo en persona.
        const far = (t) => M.houses && MAP && !t.k.length && !t.wound.length && !t.hurt && !t.steal && !t.rel;
        const crowdMul = (t) => traitMul(a)(t) * fresh(t) * (MAP && near.length > 1 && t.n >= 2 ? 4 : 1);
        // Necesidad: con mucha sed o hambre y sin provisiones, se va a por quien sí las tiene.
        const dz = desperation(a, near, lethal, ph, dead);
        if (dz) { pool = pool.filter((p) => !dz.includes(p.id)); continue; }
        let ev = memoryEvent(a, near, lethal, ph, dead), act = null;
        if (ev) { pool = pool.filter((p) => !ev.ids.includes(p.id)); if (MAP) ev.z = a.z; }
        else {
          const before = new Map();
          let t = null;
          // 1) evento de relaciones, según el nivel de drama
          if (dramaP && Math.random() < dramaP * (has(a, "romantic") || has(a, "charismatic") ? 1.4 : 1) * (MAP && near.length > 1 ? 2 : 1)) {
            const bioR = MAP ? MAP.zones[a.z].bio : null;
            const fits = (t) => t.n <= near.length && t.k.length < nAlive && (!t.bio || !MAP || t.bio.includes(bioR)) && (Array.isArray(t.es) || ctxFits(t, a));
            for (const c of weighted(relPool.filter(fits), (x) => traitMul(a)(x) * fresh(x))) { act = chooseReq(c, near); if (act) { t = c; break; } }
          }
          // 2) evento propio del universo
          if (!t) {
            const bio = MAP ? MAP.zones[a.z].bio : null;
            const fits = (t) => t.ph.includes(ph.id) && t.n <= (far(t) ? pool.length : near.length) && t.k.length < nAlive && (!t.bio || !MAP || t.bio.includes(bio)) && ctxFits(t, a) &&
              (!t.need || a.inv.includes(t.need)) && (!t.needWound || a.wounds > 0) && (!(t.al === "break" || t.ally) || a.al != null || (t.ally && TEAMS && !M.houses));
            const fatal = Math.random() < actorLethal(a, lethal);
            let cands = weighted(M.T.filter((t) => fits(t) && (t.k.length > 0) === fatal), crowdMul);
            if (!cands.length) cands = weighted(M.T.filter(fits), crowdMul);
            for (const c of cands) { act = pickActors(c, far(c) ? pool : near); if (act) { t = c; break; } }
          }
          if (!t) { pool.shift(); continue; }
          markUsed(t);
          pool = pool.filter((p) => !act.includes(p));
          // Duelos: si {B} es más fuerte, puede darle la vuelta (salvo que dependa de un objeto de {A}).
          if (act.length === 2 && t.k.length === 1 && t.k[0] === 1 && t.by[0] === 0 && !t.need && !t.same) {
            const pA = t.contest ? t.contest(X, act[0], act[1]) : winChance(act[0], act[1]) + 0.12;
            if (Math.random() > pA) act.reverse();
          }
          // Quien va a morir puede salvarse: armadura, capa, su animal, su pareja o un aliado, o un amuleto.
          if (CO && t.k.length === 1 && !t.rel) {
            const g = guard(act[t.k[0]], t.by.length ? act[t.by[0]] : null, act, ph, dead);
            if (g) { steps.push({ type: "ev", ev: g, left: alive().length, s: snap() }); cur = null; pool = pool.filter((p) => p.alive); continue; }
          }
          // rasgo: afortunados y astutos a veces se libran de una muerte segura
          // Objetos defensivos: el escudo para un golpe (y se rompe); los prismáticos avisan de una emboscada.
          if (ESC && t.k.length === 1 && !t.rel && t.by.length) {
            const v = act[t.k[0]], k = act[t.by[0]];
            const def = v.inv.includes("shield") && Math.random() < 0.55 ? "shield" : v.inv.includes("binoculars") && Math.random() < 0.3 ? "binoculars" : null;
            if (def) {
              ev = cur = base([k, v], def === "shield" ? ESC.shield : ESC.spotted);
              ev.kind = "escape"; ev.used.push(def); if (def === "shield") v.inv.splice(v.inv.indexOf("shield"), 1);
              if (MAP) ev.z = v.z;
              if (cfg.rel) { X.add(v, k, -40); X.mem(v, "attacked", { b: k }); }
              steps.push({ type: "ev", ev, left: alive().length, s: snap() });
              cur = null;
              continue;
            }
          }
          // En su base, los peligros del entorno casi nunca acaban con nadie.
          if (MAP && M.baseShelter && t.k.length && !t.by.length && !t.rel && t.k.some((i) => baseHere(act[i])) && Math.random() < 0.8) {
            const who = t.k.map((i) => act[i]).filter((v) => baseHere(v));
            ev = cur = base(who.slice(0, 1), M.baseSafe || M.baseShelter);
            ev.kind = "escape"; ev.z = who[0].z;
            steps.push({ type: "ev", ev, left: alive().length, s: snap() });
            cur = null;
            continue;
          }
          if (ESC && t.k.length === 1 && !t.rel) {
            const v = act[t.k[0]], k = t.by.length ? act[t.by[0]] : null;
            // Carismático: a veces convence a quien iba a matarle de que le deje vivir.
            const talk = k && has(v, "charismatic") && ESC.talked && !has(k, "aggressive") ? 0.25 : 0;
            const p = (has(v, "lucky") ? 0.45 : 0) + (has(v, "cunning") ? 0.2 : 0) + (has(v, "survivor") ? 0.25 : 0) + talk;
            if (p && Math.random() < p) {
              const esc = k ? [k, v] : [v];
              const byTalk = talk && Math.random() < talk / p;
              ev = cur = base(esc, byTalk ? ESC.talked : k ? ESC.attack : ESC.alone);
              if (LF) v.fame.escapes++;
              ev.kind = "escape"; ev.trait = [v.id, byTalk ? "charismatic" : has(v, "lucky") ? "lucky" : "cunning"]; if (MAP) ev.z = v.z;
              if (k && cfg.rel) { X.add(v, k, -45); X.mem(v, "attacked", { b: k }); }
              steps.push({ type: "ev", ev, left: alive().length, s: snap() });
              cur = null;
              continue;
            }
          }
          for (const [x, y] of pairs(act)) before.set(x.id + "-" + y.id, status(x, y));

          ev = cur = base(act, t);
          ev.noRise = t.noRise;
          ev.kind = t.kind;
          if (MAP) ev.z = a.z;
          const A = act[0];
          for (const it of t.get) { const item = it === "pack" ? pick(M.pack) : it; if (give(A, item)) ev.got.push(item); }
          if (t.need) ev.used.push(t.need);
          if (t.use && t.need) A.inv.splice(A.inv.indexOf(t.need), 1);
          if (t.steal) { const b = act[1]; for (const it of b.inv.splice(0)) if (give(A, it)) ev.stolen.push(it); if (cfg.rel) { X.add(b, A, -40); X.mem(b, "robbed", { b: A }); } }
          if (t.hurt && cfg.rel) { X.add(act[1], A, -55); X.mem(act[1], "attacked", { b: A }); }
          if (t.al === "form") ev.al = join(act);
          if (t.al === "break") { leave(A); ev.broke = true; }
          for (const i of t.xp || []) X.lv(act[i], 1);
          for (const i of t.wound || []) { const p = act[i]; p.wounds = Math.min(3, p.wounds + 1); if (p.wounds > 1) p.woundAge = Math.max(p.woundAge, 1); }
          for (const i of t.heal || []) { const p = act[i]; p.wounds = Math.max(0, p.wounds - 1); p.woundAge = 0; }
          for (const i of t.eat || []) act[i].hunger = 0;
          for (const i of t.drink || []) act[i].thirst = 0;
          if (t.fx) t.fx(X, act[0], act[1], act[2], ev);
          const killer = t.by.length ? act[t.by[0]] : null;
          for (const i of t.k) {
            const v = act[i];
            if (t.same && killer && cfg.rel) for (const p of alive()) if (p !== killer && (R[p.id][v.id] >= 50 || p.partner === v.id)) X.mem(p, "betrayed", { b: killer });
            kill(v, killer, ph, ev, dead);
          }
          for (const i of t.by) act[i].kills += t.k.length;
          // Quien mata en equipo queda aliado (en la Arena): la historia no los olvida.
          if (!M.houses && t.by.length > 1 && !t.al) {
            const team = t.by.map((i) => act[i]).filter((p) => p.alive);
            if (TEAMS) team.splice(0, team.length, ...team.filter((p, i, arr) => arr.findIndex((q) => q.g === p.g) === i)); // compañeros de equipo no necesitan alianza
            if (team.length > 1 && !team.every((p) => allied(p, team[0]))) ev.al = join(team);
          }
          if (t.same && t.k.length && killer) { leave(killer); ev.broke = true; ev.kind = "betray"; }
          if (LF) { if (t.steal && sameSide(act[0], act[1])) addSecret(act[0], "theft", act[1]); if (t.kind === "comic" || t.kind === "stupid") act[0].fame.comic++; }
          if (cfg.rel) for (const [x, y] of pairs(act)) {
            if (!x.alive || !y.alive) continue;
            const was = before.get(x.id + "-" + y.id), now = status(x, y);
            if (was !== now) {
              const kind = now || (was === "couple" ? "split" : "neutral");
              ev.rel.push([x.id, y.id, kind]);
              const d = { couple: 20, friend: 8, split: -20 }[kind] || 0;
              moodBy(x, d); moodBy(y, d);
            }
          }
        }
        steps.push({ type: "ev", ev, left: alive().length, s: snap() });
        cur = null;
      }
      pending.push(...dead); paceAfter(dead.length);
      if (homes.size && !over()) {
        for (const [p, z] of homes) if (p.alive) p.z = z;
        if (M.homeText) { const ev = cur = base(alive().slice(0, 4), M.homeText); ev.kind = "travel"; ev.z = alive()[0].z; steps.push({ type: "ev", ev, left: alive().length, s: snap() }); cur = null; }
      }
      if (ph.recap || over()) {
        const s = snap(), left = alive().length;
        steps.push({ type: "recap", t: M.recap, ids: pending.slice(), left, s });
        for (const id of pending) steps.push({ type: "fallen", id, left, s });
        pending.length = 0;
      }
    }
  }
  const surv = alive().sort((a, b) => b.kills - a.kills || b.lv - a.lv);
  const rank = [...surv, ...order.slice().reverse().map((id) => P[id])];
  steps.push({ type: "win", w: surv[0].id, left: surv.length, s: snap() });
  return { mode: M.id, size, cfg, P, steps, rank, houses: !!M.houses, teams: TEAMS, map: MAP, world, narr: narrKey };
}

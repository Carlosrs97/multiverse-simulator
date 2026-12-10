// Efectos de sonido sintetizados con Web Audio: no hay archivos de audio.
// El navegador solo deja sonar audio después de un clic, así que el contexto
// se crea la primera vez que el usuario pulsa algo.
let ctx = null;
let muted = false;

export const setMuted = (m) => { muted = m; if (m && typeof ambient === "function") ambient(false); };
export const isMuted = () => muted;

function ac() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch (e) { return null; }
}

function tone(freq, dur, { type = "sine", vol = 0.12, to = null, delay = 0 } = {}) {
  const c = ac(); if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

const NOISE = new Map();
function noise(dur, { vol = 0.2, freq = 800, delay = 0 } = {}) {
  const c = ac(); if (!c || muted) return;
  const t0 = c.currentTime + delay;
  // El ruido de cada duración se genera una sola vez y se reutiliza.
  const key = Math.round(dur * 1000);
  let buf = NOISE.get(key);
  if (!buf) {
    buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    NOISE.set(key, buf);
  }
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; f.type = "lowpass"; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

const BASE = {
  tick() { tone(660, 0.06, { type: "triangle", vol: 0.05 }); },
  phase() { tone(220, 0.5, { type: "sawtooth", vol: 0.05, to: 440 }); tone(330, 0.6, { vol: 0.06, delay: 0.08 }); },
  cannon() { noise(0.9, { vol: 0.5, freq: 260 }); tone(90, 0.7, { vol: 0.25, to: 35 }); },
  bell() { [520, 1040, 1560].forEach((f, i) => tone(f, 1.6, { vol: 0.07 / (i + 1) })); },
  hit() { noise(0.18, { vol: 0.25, freq: 1800 }); tone(180, 0.2, { type: "square", vol: 0.05, to: 60 }); },
  item() { tone(880, 0.08, { type: "square", vol: 0.04 }); tone(1320, 0.12, { type: "square", vol: 0.04, delay: 0.07 }); },
  ally() { tone(523, 0.25, { vol: 0.07 }); tone(659, 0.3, { vol: 0.07, delay: 0.1 }); tone(784, 0.4, { vol: 0.07, delay: 0.2 }); },
  betray() { tone(400, 0.4, { type: "sawtooth", vol: 0.05, to: 180 }); },
  war() { tone(110, 0.9, { type: "sawtooth", vol: 0.07, to: 98 }); tone(165, 0.9, { type: "sawtooth", vol: 0.05, delay: 0.15 }); noise(0.4, { vol: 0.2, freq: 400, delay: 0.1 }); },
  love() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.45, { vol: 0.06, delay: i * 0.09 })); tone(1568, 0.8, { type: "triangle", vol: 0.04, delay: 0.38 }); },
  heartbreak() { tone(660, 0.35, { type: "triangle", vol: 0.07, to: 440 }); tone(440, 0.6, { type: "triangle", vol: 0.06, delay: 0.3, to: 300 }); },
  mourn() { tone(294, 1.2, { vol: 0.06 }); tone(349, 1.2, { vol: 0.04, delay: 0.25 }); },
  // Cuernos de guerra y choque de ejércitos.
  horn() { tone(147, 1.1, { type: "sawtooth", vol: 0.06, to: 165 }); tone(220, 1.1, { type: "sawtooth", vol: 0.04, delay: 0.25, to: 247 }); },
  clash() { for (let i = 0; i < 5; i++) noise(0.14, { vol: 0.22, freq: 2200 - i * 250, delay: i * 0.11 }); tone(110, 0.8, { type: "square", vol: 0.05, to: 55, delay: 0.1 }); noise(0.8, { vol: 0.3, freq: 300, delay: 0.5 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { type: "triangle", vol: 0.09, delay: i * 0.13 })); tone(1047, 1.2, { vol: 0.06, delay: 0.55 }); }
};

// ---------- instrumentos ----------
// Tambor grave (timbal de guerra): seno con caída de tono + golpe de ruido.
function drum(delay = 0, { f = 80, vol = 0.5, dur = 0.5 } = {}) {
  tone(f * 1.9, dur, { vol, to: f * 0.55, delay });
  noise(0.08, { vol: vol * 0.45, freq: 1400, delay });
}
// Metal (trompeta, cuerno): diente de sierra con filtro que se abre y vibrato suave.
function brass(freq, dur, { vol = 0.09, delay = 0 } = {}) {
  const c = ac(); if (!c || muted) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
  const lfo = c.createOscillator(), lg = c.createGain();
  o.type = "sawtooth"; o2.type = "square"; o.frequency.value = freq; o2.frequency.value = freq * 1.003;
  lfo.frequency.value = 5.5; lg.gain.value = freq * 0.008; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  f.type = "lowpass"; f.Q.value = 2;
  f.frequency.setValueAtTime(400, t0); f.frequency.linearRampToValueAtTime(freq * 6, t0 + 0.06); f.frequency.exponentialRampToValueAtTime(freq * 3, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.04);
  g.gain.setValueAtTime(vol, t0 + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(f); o2.connect(f); f.connect(g).connect(c.destination);
  for (const x of [o, o2, lfo]) { x.start(t0); x.stop(t0 + dur + 0.05); }
}
// Cuerda pulsada (laúd): nota corta y brillante.
const pluck = (freq, delay = 0, vol = 0.07) => { tone(freq, 0.5, { type: "triangle", vol, delay }); tone(freq * 2, 0.18, { vol: vol * 0.4, delay }); };
// Latido: dos golpes sordos.
const heartbeat = (delay = 0, vol = 0.45) => { tone(55, 0.22, { vol, to: 38, delay }); tone(52, 0.26, { vol: vol * 0.8, to: 36, delay: delay + 0.24 }); };
// Golpe disonante de película de terror.
const stab = (delay = 0) => { [233, 247, 349, 370].forEach((f) => tone(f, 0.9, { type: "sawtooth", vol: 0.035, delay })); noise(0.5, { vol: 0.3, freq: 3500, delay }); };

// ---------- sonidos de cada universo ----------
// Lo que un universo no redefine usa el sonido básico.
const THEMES = {
  // Arena: tambores de guerra y metal.
  arena: {
    tick() { drum(0, { f: 140, vol: 0.12, dur: 0.18 }); },
    phase() { [0, 0.18, 0.36, 0.5, 0.62].forEach((d, i) => drum(d, { f: i === 4 ? 60 : 85, vol: i === 4 ? 0.6 : 0.35 })); brass(147, 1.1, { vol: 0.05, delay: 0.62 }); },
    cannon() { drum(0, { f: 50, vol: 0.7, dur: 1 }); noise(1, { vol: 0.45, freq: 220 }); drum(0.45, { f: 70, vol: 0.4 }); },
    hit() { drum(0, { f: 110, vol: 0.35, dur: 0.25 }); noise(0.16, { vol: 0.28, freq: 3200, delay: 0.02 }); },
    war() { [0, 0.15, 0.3].forEach((d) => drum(d, { f: 75, vol: 0.4 })); brass(110, 1.2, { vol: 0.06, delay: 0.3 }); },
    win() { [0, 0.15, 0.3, 0.45].forEach((d) => drum(d, { f: 80, vol: 0.4 })); [[262, 0.6], [330, 0.75], [392, 0.9], [523, 1.05]].forEach(([f, d]) => brass(f, 0.5, { vol: 0.07, delay: d })); brass(523, 1.6, { vol: 0.08, delay: 1.25 }); brass(392, 1.6, { vol: 0.05, delay: 1.25 }); drum(1.25, { f: 55, vol: 0.7, dur: 1.2 }); }
  },
  // Casas: trompetas, campanas, laúd.
  casas: {
    tick() { pluck(392, 0, 0.05); },
    phase() { brass(262, 0.22, { vol: 0.07 }); brass(262, 0.12, { vol: 0.07, delay: 0.24 }); brass(330, 0.22, { vol: 0.07, delay: 0.38 }); brass(392, 0.9, { vol: 0.08, delay: 0.62 }); brass(523, 0.9, { vol: 0.05, delay: 0.62 }); },
    ally() { pluck(392); pluck(494, 0.12); pluck(587, 0.24); pluck(784, 0.36); },
    item() { pluck(659, 0, 0.05); pluck(988, 0.08, 0.04); },
    war() { brass(147, 1.3, { vol: 0.08 }); brass(220, 1.1, { vol: 0.05, delay: 0.3 }); drum(0.2, { f: 70, vol: 0.3 }); drum(0.5, { f: 70, vol: 0.3 }); },
    win() { [[392, 0], [392, 0.18], [392, 0.3], [523, 0.45], [659, 0.75], [784, 1.05]].forEach(([f, d]) => brass(f, d >= 1 ? 1.4 : 0.26, { vol: 0.08, delay: d })); brass(523, 1.4, { vol: 0.05, delay: 1.05 }); BASE.bell(); }
  },
  // Zombis: latidos, disonancias, estática.
  zombis: {
    tick() { noise(0.04, { vol: 0.08, freq: 5000 }); },
    phase() { heartbeat(0); heartbeat(0.85, 0.38); tone(70, 2.2, { type: "sawtooth", vol: 0.025, to: 62 }); tone(1480, 1.6, { vol: 0.012, to: 1520, delay: 0.3 }); },
    cannon() { stab(); tone(45, 1.2, { vol: 0.35, to: 30 }); },
    hit() { noise(0.12, { vol: 0.35, freq: 900 }); tone(95, 0.3, { vol: 0.3, to: 40 }); },
    item() { tone(1200, 0.05, { type: "square", vol: 0.03 }); noise(0.05, { vol: 0.05, freq: 6000, delay: 0.05 }); },
    ally() { tone(220, 0.6, { type: "triangle", vol: 0.06 }); tone(277, 0.7, { type: "triangle", vol: 0.05, delay: 0.15 }); tone(330, 0.9, { type: "triangle", vol: 0.05, delay: 0.3 }); },
    betray() { stab(); },
    mourn() { tone(196, 1.6, { type: "triangle", vol: 0.06 }); tone(233, 1.6, { type: "triangle", vol: 0.04, delay: 0.3 }); },
    win() { tone(110, 3, { type: "sawtooth", vol: 0.03 }); [220, 262, 330, 392].forEach((f, i) => tone(f, 2.4, { type: "triangle", vol: 0.05, delay: i * 0.35 })); }
  }
};

const theme = () => THEMES[(typeof document !== "undefined" && document.body.dataset.mode) || ""] || {};
export const sfx = new Proxy(BASE, { get: (t, k) => theme()[k] || t[k] });

// Ambiente del apocalipsis: un zumbido grave que respira, muy bajo. Solo mientras se juega.
let amb = null;
export function ambient(on) {
  const c = on ? ac() : ctx;
  if (amb) { try { amb.g.gain.setTargetAtTime(0, c.currentTime, 0.5); const a = amb; setTimeout(() => a.nodes.forEach((n) => n.stop()), 1500); } catch (e) { /* nada */ } amb = null; }
  if (!on || !c || muted || theme() !== THEMES.zombis) return;
  const g = c.createGain(), f = c.createBiquadFilter(), o1 = c.createOscillator(), o2 = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain();
  o1.type = "sawtooth"; o1.frequency.value = 41; o2.type = "sawtooth"; o2.frequency.value = 41.7;
  f.type = "lowpass"; f.frequency.value = 160; lfo.frequency.value = 0.08; lg.gain.value = 90; lfo.connect(lg).connect(f.frequency);
  g.gain.value = 0; g.gain.setTargetAtTime(0.03, c.currentTime, 2);
  o1.connect(f); o2.connect(f); f.connect(g).connect(c.destination);
  [o1, o2, lfo].forEach((n) => n.start());
  amb = { g, nodes: [o1, o2, lfo] };
}

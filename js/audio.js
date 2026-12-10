// Efectos de sonido sintetizados con Web Audio: no hay archivos de audio.
// El navegador solo deja sonar audio después de un clic, así que el contexto
// se crea la primera vez que el usuario pulsa algo.
let ctx = null;
let muted = false;

export const setMuted = (m) => { muted = m; };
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

export const sfx = {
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

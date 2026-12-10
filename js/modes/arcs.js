// Historias que duran varios días.
// Cada historia empieza cuando se dan ciertas condiciones (spawn), avanza un paso cada pocas fases
// (step) y su final depende de lo que pase entre medias: quién está cerca, qué objetos hay, los
// rasgos de cada uno y las relaciones. Cada paso devuelve:
//   { text, ids: [personas en orden {A},{B},{C}], kind, kill: [quién muere], killer, x: alguien ya caído,
//     fx: (X, ev) => efectos, wait: fases hasta el siguiente paso, end: true si termina }
// Las historias no hacen falta para nada más del motor: si se quitan de aquí, simplemente no ocurren.
import { L } from "../engine.js";

const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const chance = (p) => Math.random() < p;

// ---------- enfermedades ----------
export const ILLNESS = {
  fever:     L("Fiebre", "Fever"),
  flu:       L("Gripe", "Flu"),
  infection: L("Infección", "Infection"),
  poison:    L("Intoxicación", "Food poisoning"),
  swamp:     L("Fiebre del pantano", "Swamp fever"),
  cough:     L("Tos negra", "Black cough"),
  plague:    L("Peste", "Plague")
};
const dzName = (k, lang) => ILLNESS[k][lang].toLowerCase();
const dz = (k, es, en) => L(es.replace("$", dzName(k, "es")), en.replace("$", dzName(k, "en")));

const illness = {
  tag: true,
  onStart: ([p], d) => { p.ill = d.dz; p.illStage = 0; },
  onEnd: ([p]) => { p.ill = 0; p.illStage = 0; },
  // Más probable con hambre, sed, heridas, en el pantano o en las Casas (peste).
  spawn(c) {
    if (c.alive().filter((q) => q.ill).length >= 2) return null; // como mucho dos enfermos a la vez
    for (const p of c.alive().sort(() => Math.random() - 0.5)) {
      if (p.ill) continue;
      const bio = c.MAP ? c.MAP.zones[p.z].bio : null;
      const risk = 0.0018 + (p.hunger >= 3 ? 0.006 : 0) + (p.thirst >= 2 ? 0.006 : 0) + p.wounds * 0.003 + (bio === "swamp" ? 0.012 : 0) - (c.has(p, "strong") ? 0.001 : 0);
      if (!chance(risk)) continue;
      const kind = bio === "swamp" ? "swamp" : c.M.houses ? pickOne(["plague", "fever", "flu", "cough"]) : p.wounds ? "infection" : p.hunger >= 3 ? "poison" : pickOne(["fever", "flu", "cough"]);
      return { ps: [p], data: { dz: kind } };
    }
    return null;
  },
  step(arc, [p], c) {
    const k = arc.data.dz;
    // ¿Alguien puede curarle? Botiquín propio, alguien cercano con botiquín, o alguien sabio.
    if (p.inv.includes("medkit") && chance(0.7)) {
      return { text: dz(k, "{A} se trata la $ con su botiquín y empieza a mejorar.", "{A} treats {A:their} $ with the med kit and starts to recover."), kind: "relief", fx: (X) => X.use(p, "medkit"), end: true };
    }
    const carer = c.near(p).find((q) => (q.inv.includes("medkit") || c.has(q, "wise") || c.has(q, "kind")) && (c.sameSide(p, q) || c.R(q, p) >= 25));
    if (carer && chance(0.55)) {
      return { text: dz(k, "{B} cuida de {A} día y noche hasta que la $ remite.", "{B} looks after {A} day and night until the $ fades."), ids: [p, carer], kind: "relief", fx: (X) => { if (carer.inv.includes("medkit")) X.use(carer, "medkit"); X.add(p, carer, 30); }, end: true };
    }
    p.illStage = (p.illStage || 0) + 1;
    // Contagio a alguien cercano.
    const victim = c.alive().filter((q) => q.ill).length < 3 ? c.near(p).find((q) => !q.ill && chance(k === "plague" || k === "cough" ? 0.25 : k === "poison" || k === "infection" ? 0 : 0.12)) : null;
    if (victim) c.start("illness", [victim], { dz: k });
    if (p.illStage < 3) {
      const t = p.illStage === 1
        ? pickOne([dz(k, "A {A} le cuesta respirar: la $ va a más.", "{A} struggles to breathe: the $ is getting worse."), dz(k, "{A} tirita bajo la manta. La $ no le da tregua.", "{A} shivers under the blanket. The $ won't let up."), dz(k, "{A} apenas puede levantarse por la $.", "{A} can barely get up because of the $.")])
        : pickOne([dz(k, "La $ deja a {A} delirando toda la noche.", "The $ leaves {A} delirious all night."), dz(k, "{A} está cada vez peor. La $ no cede.", "{A} keeps getting worse. The $ won't break."), dz(k, "{A} ya no puede ni comer: la $ se lo está llevando.", "{A} can't even eat anymore: the $ is taking {A:them}.")]);
      const ids = victim ? [p, victim] : [p];
      const text = victim ? L(t.es + " Y se la ha contagiado a {B}.", t.en + " And {A:they}'s passed it to {B}.") : t;
      return { text, ids, kind: "worse", wait: 1 + Math.floor(Math.random() * 2) };
    }
    // Crisis: se supera o no.
    const live = 0.55 + (c.has(p, "strong") ? 0.15 : 0) + (c.has(p, "lucky") ? 0.15 : 0) - (c.lethal - 1) * 0.4;
    if (chance(live) || c.alive().length <= 2) return { text: dz(k, "Cuando nadie daba nada por {A:el}, {A} supera la $. Está débil, pero viv{A:o}.", "When no one gave {A:them} a chance, {A} beats the $. Weak, but alive."), kind: "relief", end: true };
    return { text: dz(k, "La $ acaba con {A}.", "The $ kills {A}."), kill: [p], kind: "starve", end: true };
  }
};

// ---------- celos ----------
const jealousy = {
  tag: true, needAll: true,
  // A tiene pareja (B) y ve a B muy cerca de C.
  spawn(c) {
    if (!c.cfg.rel || c.cfg.romance === "off") return null;
    for (const a of c.alive()) {
      if (a.partner == null) continue;
      const b = c.alive().find((q) => q.id === a.partner);
      if (!b) continue;
      const rival = c.near(b).find((q) => q !== a && (c.R(b, q) >= 40 || c.R(q, b) >= 45));
      if (rival && chance(c.has(a, "vengeful") || c.has(a, "romantic") ? 0.3 : 0.15)) return [a, b, rival];
    }
    return null;
  },
  step(arc, [a, b, cc], c) {
    if (a.partner !== b.id) return null; // ya no son pareja
    if (arc.step === 0) return { text: pickOne([L("{A} se da cuenta de cómo mira {B} a {C}. No le gusta nada.", "{A} notices the way {B} looks at {C}. {A:they} doesn't like it one bit."), L("{A} pilla a {B} y {C} riéndose a solas. Algo se le revuelve por dentro.", "{A} catches {B} and {C} laughing alone. Something twists inside {A:them}.")]), ids: [a, b, cc], kind: "heartbreak", fx: (X) => X.add(a, cc, -15) };
    if (arc.step === 1) return { text: pickOne([L("{A} sigue a escondidas a {B}. Cada vez que {B} habla con {C}, aprieta los puños.", "{A} secretly follows {B}. Every time {B} talks to {C}, {A:they} clenches {A:their} fists."), L("{A} y {B} discuten en voz baja por culpa de {C}. Ninguno cede.", "{A} and {B} argue in whispers because of {C}. Neither gives in.")]), ids: [a, b, cc], kind: "heartbreak", fx: (X) => { X.add(a, cc, -20); X.both(a, b, -10); } };
    // Desenlace.
    const opts = [
      ["talk", (c.has(a, "kind") ? 3 : 1) + (c.R(a, b) >= 60 ? 2 : 0)],
      ["fight", c.has(a, "aggressive") ? 3 : 1.5],
      ["break", c.R(b, cc) > c.R(b, a) ? 3 : 0.8],
      ["kill", c.canFight(a, cc) && (c.has(a, "vengeful") || c.has(a, "aggressive")) ? 1.2 * c.lethal : 0]
    ];
    let r = Math.random() * opts.reduce((t, o) => t + o[1], 0), pickd = "talk";
    for (const [k, w] of opts) { r -= w; if (r <= 0) { pickd = k; break; } }
    if (pickd === "talk") return { text: L("{A} y {B} por fin hablan de {C}. Era todo un malentendido, o eso quieren creer.", "{A} and {B} finally talk about {C}. It was all a misunderstanding, or so they want to believe."), ids: [a, b, cc], kind: "love", fx: (X) => X.both(a, b, 20), end: true };
    if (pickd === "fight") return { text: L("Los celos pueden con {A}: se enfrenta a {C} delante de {B} y acaban a golpes.", "Jealousy gets the better of {A}: {A:they} confronts {C} in front of {B} and it comes to blows."), ids: [a, b, cc], kind: "heartbreak", fx: (X) => { cc.wounds = Math.min(3, cc.wounds + 1); X.add(cc, a, -40); X.add(b, a, -10); }, end: true };
    if (pickd === "break") return { text: L("{B} se cansa de los celos de {A} y le deja… para irse con {C}.", "{B} gets tired of {A}'s jealousy and leaves {A:them}… for {C}."), ids: [a, b, cc], kind: "heartbreak", fx: (X) => { X.split(a, b); X.mem(a, "breakup", { b }); if (cc.partner == null && b.partner == null) X.couple(b, cc); }, end: true };
    return { text: L("Ciego de celos, {A} acaba con {C}. {B} nunca se lo perdonará.", "Blind with jealousy, {A} kills {C}. {B} will never forgive {A:them}."), ids: [a, cc, b], kill: [cc], killer: a, kind: "betray", fx: (X) => { X.add(b, a, -80); X.split(a, b); }, end: true };
  }
};

// ---------- rivalidad que va a más ----------
const rivalry = {
  tag: true, needAll: true,
  spawn(c) {
    for (const a of c.alive()) {
      const b = c.near(a).find((q) => c.R(a, q) <= -45 && c.R(q, a) <= -30 && c.canFight(a, q));
      if (b && chance(0.25)) return [a, b];
    }
    return null;
  },
  step(arc, [a, b], c) {
    if (arc.step === 0) return { text: pickOne([L("{A} y {B} no pueden ni verse. Cada vez que se cruzan, saltan chispas.", "{A} and {B} can't stand each other. Sparks fly every time they cross paths."), L("{A} se burla de {B} delante de todos. {B} jura que se la devolverá.", "{A} mocks {B} in front of everyone. {B} swears payback.")]), ids: [a, b], fx: (X) => X.both(a, b, -8) };
    if (arc.step === 1) {
      if (chance(0.15)) return { text: L("Contra todo pronóstico, {A} y {B} entierran el hacha. Quién lo diría.", "Against all odds, {A} and {B} bury the hatchet. Who would have thought."), ids: [a, b], fx: (X) => { X.both(a, b, 60); }, end: true };
      const it = b.inv[0];
      return { text: it ? L("{A} sabotea a {B}: le roba sus cosas mientras duerme.", "{A} sabotages {B}: steals {B:their} things while {B:they} sleeps.") : L("{A} le tiende una trampa a {B}, que sale herid{B:o} por poco.", "{A} sets a trap for {B}, who barely gets out hurt."), ids: [a, b], fx: (X) => { if (it) X.take(b, a, it); else b.wounds = Math.min(3, b.wounds + 1); X.add(b, a, -20); } };
    }
    // Duelo final de la rivalidad.
    const wa = c.power(a) + Math.random() * 6, wb = c.power(b) + Math.random() * 6;
    const [w, l] = wa >= wb ? [a, b] : [b, a];
    if (c.alive().length > 2 && chance(0.55 * c.lethal)) return { text: L("La rivalidad entre {A} y {B} acaba como tenía que acabar: a muerte. Solo {A} sale en pie.", "The feud between {A} and {B} ends the only way it could: to the death. Only {A} walks away."), ids: [w, l], kill: [l], killer: w, kind: "duel", end: true };
    return { text: L("{A} humilla a {B} en un duelo delante de todos. {B} no levantará cabeza en días.", "{A} humiliates {B} in a duel in front of everyone. {B} won't hold {B:their} head up for days."), ids: [w, l], fx: (X) => { l.wounds = Math.min(3, l.wounds + 1); X.lv(w, 1); }, end: true };
  }
};

// ---------- maestro y aprendiz ----------
const mentor = {
  needAll: true,
  spawn(c) {
    for (const a of c.alive()) {
      const b = c.near(a).find((q) => a.lv >= q.lv + 3 && c.R(a, q) >= 20 && c.R(q, a) >= 20);
      if (b && chance(0.2)) return [a, b];
    }
    return null;
  },
  step(arc, [a, b], c) {
    if (arc.step < 2) {
      return { text: arc.step === 0 ? L("{A} decide tomar a {B} bajo su protección y enseñarle todo lo que sabe.", "{A} takes {B} under {A:their} wing to teach {B:them} everything {A:they} knows.") : pickOne([L("{A} obliga a {B} a entrenar hasta el agotamiento. {B} ya no es la misma persona.", "{A} drills {B} to exhaustion. {B} isn't the same person anymore."), L("{B} aprende de {A} a moverse sin hacer ruido y a leer el terreno.", "{B} learns from {A} to move silently and read the terrain.")]), ids: [a, b], fx: (X) => { X.lv(b, 1); X.both(a, b, 10); } };
    }
    X_lv(b, 1);
    if (b.lv >= a.lv) return { text: L("El alumno supera al maestro: {B} vence a {A} en un combate de práctica. {A} sonríe orgullos{A:o}.", "The student surpasses the master: {B} beats {A} in a practice bout. {A} smiles with pride."), ids: [a, b], fx: (X) => X.both(a, b, 20), end: true };
    return { text: L("{A} da por terminada la formación de {B}: \"Ya no me necesitas\".", "{A} declares {B}'s training complete: \"You don't need me anymore.\""), ids: [a, b], fx: (X) => X.both(a, b, 15), end: true };
  }
};
function X_lv(p, d) { p.lv += d; }

// ---------- una pierna mal herida ----------
const limp = {
  tag: true,
  spawn(c) {
    const p = c.alive().find((q) => q.wounds >= 2 && chance(0.1));
    return p ? [p] : null;
  },
  step(arc, [p], c) {
    if (arc.step === 0) return { text: L("{A} cojea de mala manera: cada paso es una tortura.", "{A} limps badly: every step is torture."), kind: "worse" };
    if (arc.step === 1) {
      const pal = c.near(p).find((q) => c.sameSide(p, q) || c.R(q, p) >= 30);
      if (pal) return chance(0.75)
        ? { text: L("{B} carga con {A} a la espalda para que no se quede atrás.", "{B} carries {A} on {B:their} back so {A:they} isn't left behind."), ids: [p, pal], fx: (X) => X.add(p, pal, 35) }
        : { text: L("{B} decide que {A} les retrasa y le deja atrás.", "{B} decides {A} is slowing them down and leaves {A:them} behind."), ids: [p, pal], kind: "betray", fx: (X) => { X.add(p, pal, -50); X.mem(p, "betrayed", { b: pal }); } };
      return { text: L("{A} se fabrica una muleta con una rama y sigue adelante.", "{A} makes a crutch from a branch and keeps going."), fx: (X) => X.lv(p, 1) };
    }
    if (chance(0.6)) return { text: L("La pierna de {A} por fin empieza a curarse.", "{A}'s leg finally starts to heal."), kind: "relief", fx: () => { p.wounds = Math.max(0, p.wounds - 1); }, end: true };
    c.start("illness", [p], { dz: "infection" });
    return { text: L("La herida de la pierna de {A} se infecta.", "The wound on {A}'s leg gets infected."), kind: "worse", end: true };
  }
};

// ---------- delirios ----------
const madness = {
  tag: true,
  spawn(c) {
    const p = c.alive().find((q) => (q.mood < 20 && chance(0.05)) || chance(0.0015));
    return p ? [p] : null;
  },
  step(arc, [p], c) {
    if (arc.step === 0) return { text: pickOne([L("{A} empieza a oír voces que nadie más oye.", "{A} starts hearing voices no one else can hear."), L("{A} habla solo durante horas. A veces se ríe.", "{A} talks to {A:themselves} for hours. Sometimes {A:they} laughs.")]), kind: "worse" };
    if (arc.step === 1) return { text: pickOne([L("{A} jura haber visto a alguien que murió hace días. Nadie le cree.", "{A} swears {A:they} saw someone who died days ago. No one believes {A:them}."), L("{A} entierra todas sus cosas \"para que no se las roben los árboles\".", "{A} buries all {A:their} things \"so the trees won't steal them\".")]), kind: "comic", fx: () => { if (chance(0.4)) p.inv.splice(0, p.inv.length); } };
    const pal = c.near(p).find((q) => c.sameSide(p, q) || c.R(q, p) >= 35);
    if (pal && chance(0.7)) return { text: L("{B} no se separa de {A} hasta que vuelve en sí. Poco a poco, {A} recupera la cabeza.", "{B} stays by {A} until {A:they} comes back. Little by little, {A} regains {A:their} mind."), ids: [p, pal], kind: "relief", fx: (X) => X.both(p, pal, 25), end: true };
    const vic = c.near(p).find((q) => c.canFight(p, q));
    if (vic && chance(0.4)) return { text: L("En pleno delirio, {A} ataca a {B} creyendo que es un monstruo.", "Delirious, {A} attacks {B}, thinking {B:they} is a monster."), ids: [p, vic], fx: (X) => { vic.wounds = Math.min(3, vic.wounds + 1); X.add(vic, p, -30); }, end: true };
    if (c.alive().length > 2 && chance(0.3)) return { text: L("{A} se aleja una noche siguiendo las voces. Nunca vuelve.", "{A} wanders off one night following the voices. Never comes back."), kill: [p], end: true };
    return { text: L("Las voces se callan un día sin más. {A} no sabe si alegrarse o tener miedo.", "The voices simply stop one day. {A} doesn't know whether to be glad or afraid."), kind: "relief", end: true };
  }
};

// ---------- el traidor en la alianza ----------
const traitor = {
  needAll: true,
  spawn(c) {
    for (const a of c.alive()) {
      if (a.al == null || !c.has(a, "treacherous")) continue;
      const b = c.alive().find((q) => q !== a && q.al === a.al);
      if (b && chance(0.12)) return [a, b];
    }
    return null;
  },
  step(arc, [a, b], c) {
    if (arc.step === 0) return { text: L("{A} empieza a esconder provisiones de la alianza. Por si acaso.", "{A} starts hiding the alliance's supplies. Just in case."), ids: [a], fx: (X) => { const it = b.inv.find((i) => i === "food" || i === "water"); if (it) X.take(b, a, it); } };
    if (arc.step === 1) {
      if (chance(0.3)) return { text: L("{B} pilla a {A} con las provisiones escondidas. {A} jura que era para todos.", "{B} catches {A} with the hidden supplies. {A} swears they were for everyone."), ids: [a, b], fx: (X) => X.add(b, a, -40), end: true };
      return { text: L("{A} mira a {B} mientras duerme y calcula cuánto le queda a la alianza.", "{A} watches {B} sleep and works out how long the alliance has left."), ids: [a, b] };
    }
    c.leave(a);
    if (c.canFight(a, b) && c.alive().length > 2 && chance(0.5 * c.lethal)) return { text: L("Llega el momento que {A} llevaba días planeando: traiciona a {B} y acaba con {B:them}.", "The moment {A} spent days planning arrives: {A:they} betrays {B} and kills {B:them}."), ids: [a, b], kill: [b], killer: a, kind: "betray", end: true };
    return { text: L("{A} desaparece de madrugada con todo lo que puede cargar. La alianza ya no existe.", "{A} vanishes before dawn with everything {A:they} can carry. The alliance is over."), ids: [a, b], kind: "betray", fx: (X) => { for (const it of b.inv.slice(0, 3)) X.take(b, a, it); X.add(b, a, -60); X.mem(b, "betrayed", { b: a }); }, end: true };
  }
};

// ---------- perdido ----------
const lost = {
  spawn(c) {
    if (!c.MAP) return null;
    const p = c.alive().find((q) => !c.near(q).length && chance(0.012));
    return p ? [p] : null;
  },
  step(arc, [p], c) {
    if (arc.step === 0) return { text: L("{A} se desorienta por completo y no sabe volver.", "{A} gets completely disoriented and can't find the way back."), fx: () => { const adj = c.MAP.adj[p.z]; p.z = pickOne(adj); } };
    if (arc.step === 1) return chance(0.5)
      ? { text: L("Tras días vagando, {A} encuentra un camino conocido. Está agotad{A:o} pero entera.", "After days wandering, {A} finds a familiar path. Exhausted but in one piece."), kind: "relief", end: true }
      : { text: L("{A} sigue perdid{A:o}. Empieza a racionar lo poco que le queda.", "{A} is still lost. {A:they} starts rationing what little is left."), fx: () => { p.hunger += 1; } };
    return { text: L("{A} por fin sale del laberinto. Ha aprendido a orientarse por las malas.", "{A} finally gets out of the maze. Learned to navigate the hard way."), kind: "relief", fx: (X) => X.lv(p, 1), end: true };
  }
};

// ---------- gafado (cómico) ----------
const curse = {
  tag: true,
  spawn(c) {
    const p = c.alive().find(() => chance(0.0012));
    return p ? [p] : null;
  },
  step(arc, [p], c) {
    if (arc.step === 0) return { text: L("{A} pisa un espejo roto y se convence de que está gafad{A:o}.", "{A} steps on a broken mirror and becomes convinced {A:they} is cursed."), kind: "comic" };
    if (arc.step === 1) return { text: pickOne([L("A {A} se le cae la comida al barro, se le rompe la cuerda y le cae un nido en la cabeza. Todo en una mañana.", "{A} drops the food in the mud, snaps the rope and gets hit by a falling nest. All in one morning."), L("{A} se niega a pasar por debajo de cualquier rama. El camino se le hace eterno.", "{A} refuses to walk under any branch. The journey takes forever.")]), kind: "comic", fx: () => { const i = p.inv.findIndex((x) => x === "food" || x === "rope"); if (i >= 0) p.inv.splice(i, 1); } };
    return chance(0.6)
      ? { text: L("{A} encuentra un trébol de cuatro hojas y declara la maldición rota. Desde entonces, todo le sale bien.", "{A} finds a four-leaf clover and declares the curse broken. Everything goes right after that."), kind: "comic", fx: (X) => { X.give(p, "medkit"); X.lv(p, 1); }, end: true }
      : { text: L("{A} decide que la maldición era una tontería… y justo entonces tropieza con una raíz.", "{A} decides the curse was nonsense… and immediately trips over a root."), kind: "comic", fx: () => { p.wounds = Math.min(3, p.wounds + 1); }, end: true };
  }
};

// ---------- conspiración (Guerra de Casas) ----------
const conspiracy = {
  modes: ["casas", "casasMapa"], needAll: true,
  spawn(c) {
    for (const a of c.alive()) {
      if (!c.has(a, "ambitious") && !c.has(a, "treacherous")) continue;
      const b = c.alive().filter((q) => q.g !== a.g && c.R(a, q) < 0).sort((x, y) => y.lv - x.lv)[0];
      if (b && chance(0.15)) return [a, b];
    }
    return null;
  },
  step(arc, [a, b], c) {
    if (arc.step === 0) return { text: L("{A} empieza a tramar en secreto la caída de {B}, de {hB}.", "{A} secretly begins plotting the downfall of {B} of {hB}."), ids: [a, b] };
    if (arc.step === 1) return { text: L("{A} compra la lealtad de un criado de {hB}. El plan avanza.", "{A} buys the loyalty of a servant of {hB}. The plan moves forward."), ids: [a, b], fx: (X) => X.stat(a, "wealth", -8) };
    if (chance(0.35)) return { text: L("La conspiración de {A} se descubre. {hA} queda en ridículo y {B} no lo olvidará.", "{A}'s plot is uncovered. {hA} is humiliated and {B} won't forget it."), ids: [a, b], fx: (X) => { X.stat(a, "diplo", -12); X.add(b, a, -60); }, end: true };
    if (c.alive().length > 2) return { text: L("La trampa de {A} se cierra: {B} muere envenenad{B:o} en su propio banquete.", "{A}'s trap springs shut: {B} dies poisoned at {B:their} own feast."), ids: [a, b], kill: [b], killer: a, kind: "betray", end: true };
    return null;
  }
};

export const ARCS = { illness, jealousy, rivalry, mentor, limp, madness, traitor, lost, curse, conspiracy };

// Etiquetas visibles en la ficha de cada personaje mientras dura la historia.
export const ARC_TAGS = {
  jealousy: L("Celoso", "Jealous"),
  rivalry: L("Rivalidad", "Feud"),
  limp: L("Cojea", "Limping"),
  madness: L("Delira", "Delirious"),
  curse: L("Gafado", "Jinxed")
};

// Nombre de cada historia, para la etiqueta de sus eventos.
export const ARC_NAMES = {
  illness: L("Enfermedad", "Illness"), jealousy: L("Celos", "Jealousy"), rivalry: L("Rivalidad", "Feud"),
  mentor: L("Maestro y aprendiz", "Mentor and pupil"), limp: L("La pierna herida", "The wounded leg"),
  madness: L("Delirios", "Delirium"), traitor: L("El traidor", "The traitor"), lost: L("Perdido", "Lost"),
  curse: L("La maldición", "The curse"), conspiracy: L("Conspiración", "Conspiracy")
};

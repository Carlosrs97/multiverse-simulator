// Eventos de relaciones, comunes a todos los universos.
// Cada plantilla R(nº actores, ES, EN, opciones):
//   req(X, a, b, c) → ¿se puede usar con estos actores?
//   fx(X, a, b, c, ev) → cambia afinidad, parejas y memoria
//   love: true = evento romántico (se desactiva si el romance está apagado)
//   k / by = como en las plantillas normales
// X es el contexto del motor: rel, add, both, mem, compat, single, partners, couple, split, fam.
// Fichas de género en el texto: {A:o} → o/a/e · {A:their} → his/her/their · {A:them}, {A:they}, {A:themselves}.
import { L } from "../engine.js";

const R = (n, es, en, o = {}) => ({ rel: true, ph: "*", n, es, en, bio: o.bio || null, k: o.k || [], by: o.by || [], req: o.req || (() => true), fx: o.fx || (() => {}), love: !!o.love, pref: o.pref || null, w: o.w || 1, get: [], need: null, xp: [], kind: null });

export const REL = [
  R(2, "{A} le cura una herida a {B} con su botiquín.", "{A} treats {B}'s wound with {A:their} med kit.",
    { pref: "high", w: 2, req: (X, a, b) => X.item(a, "medkit") && X.wounded(b) && X.rel(a, b) > 10, fx: (X, a, b) => { X.use(a, "medkit"); X.setWounds(b, -1); X.add(b, a, 30); X.mem(b, "saved", { b: a }); } }),
  R(2, "{A} le regala a {B} su cantimplora.", "{A} gives {B} {A:their} canteen.",
    { pref: "high", req: (X, a, b) => X.item(a, "water") && !X.item(b, "water") && X.rel(a, b) > 30, fx: (X, a, b) => { X.take(a, b, "water"); X.add(b, a, 25); } }),
  R(2, "{A} y {B} se cuentan sus miedos junto al fuego.", "{A} and {B} share their fears by the fire.",
    { pref: "high", req: (X, a, b) => X.rel(a, b) > -10 && X.rel(b, a) > -10, fx: (X, a, b) => X.both(a, b, 22) }),
  R(2, "{A} hace reír a {B} en el peor momento posible.", "{A} makes {B} laugh at the worst possible moment.",
    { req: (X, a, b) => X.rel(b, a) > -20, fx: (X, a, b) => X.both(a, b, 15) }),
  R(2, "{A} le confiesa un secreto a {B}.", "{A} tells {B} a secret.",
    { pref: "high", req: (X, a, b) => X.rel(a, b) > 15, fx: (X, a, b) => X.both(a, b, 16) }),
  R(2, "{A} le enseña a {B} todo lo que sabe de combate.", "{A} teaches {B} all {A:their} fighting tricks.",
    { pref: "high", req: (X, a, b) => X.rel(a, b) > 20 && a.lv > b.lv, fx: (X, a, b) => { X.lv(b, 1); X.both(a, b, 12); } }),
  R(2, "{A} y {B} entrenan juntos hasta caer rendidos.", "{A} and {B} train together until they drop.",
    { pref: "high", req: (X, a, b) => X.avg(a, b) > 0, fx: (X, a, b) => { X.lv(a, 1); X.lv(b, 1); X.both(a, b, 10); } }),
  R(2, "{A} salva a {B} de caer por un barranco.", "{A} saves {B} from falling off a cliff.",
    { bio: ["mountain", "caves"], fx: (X, a, b) => { X.add(b, a, 45); X.add(a, b, 12); X.mem(b, "saved", { b: a }); } }),
  R(2, "{A} le deja a {B} parte de su comida sin decir nada.", "{A} quietly leaves {B} part of {A:their} food.",
    { pref: "high", req: (X, a, b) => X.rel(a, b) > 0, fx: (X, a, b) => X.add(b, a, 25) }),
  R(2, "{A} y {B} discuten a gritos por una tontería.", "{A} and {B} have a shouting match over nothing.",
    { pref: "low", req: (X, a, b) => X.avg(a, b) < 35, fx: (X, a, b) => X.both(a, b, -22) }),
  // "Delante de todos" solo si de verdad hay gente alrededor.
  R(2, "{A} humilla a {B} delante de todos.", "{A} humiliates {B} in front of everyone.",
    { pref: "low", req: (X, a, b) => X.rel(a, b) < 25 && X.crowd(a) >= 4,
      fx: (X, a, b) => { X.add(b, a, -48); X.add(a, b, -8); X.mem(b, "humiliated", { b: a }); } }),
  R(2, "{A} se burla de {B} sin piedad.", "{A} mocks {B} mercilessly.",
    { pref: "low", req: (X, a, b) => X.rel(a, b) < 25, fx: (X, a, b) => { X.add(b, a, -32); X.add(a, b, -6); } }),
  R(2, "{A} y {B} por fin hacen las paces.", "{A} and {B} finally make peace.",
    { req: (X, a, b) => !X.has(a, "vengeful") && !X.has(b, "vengeful") && Math.min(X.rel(a, b), X.rel(b, a)) <= -30 && !X.memHas(a, "lost", b) && !X.memHas(b, "lost", a), fx: (X, a, b) => { X.set(a, b, 20); X.set(b, a, 20); } }),
  // ---- romance ----
  R(2, "{A} no puede dejar de mirar a {B}.", "{A} can't stop looking at {B}.",
    { w: 1.5, pref: "high", love: true, req: (X, a, b) => X.compat(a, b) && X.single(a) && X.rel(a, b) > -10, fx: (X, a, b) => { X.add(a, b, 30); X.add(b, a, 15); } }),
  R(2, "{A} y {B} comparten un momento a solas bajo las estrellas.", "{A} and {B} share a quiet moment under the stars.",
    { w: 2.5, pref: "high", love: true, req: (X, a, b) => X.compat(a, b) && X.single(a) && X.single(b) && X.rel(a, b) >= 15 && X.rel(b, a) >= 5, fx: (X, a, b) => X.both(a, b, 25) }),
  R(2, "{A} y {B} se besan. Ya es oficial: son pareja.", "{A} and {B} kiss. It's official: they're a couple.",
    { w: 6, pref: "high", love: true, req: (X, a, b) => X.compat(a, b) && X.single(a) && X.single(b) && X.rel(a, b) >= 35 && X.rel(b, a) >= 35,
      fx: (X, a, b, c, ev) => { X.couple(a, b); X.mem(a, "love", { b }); X.mem(b, "love", { b: a }); ev.kind = "love"; } }),
  R(2, "{A} se declara a {B}, que le rechaza sin miramientos.", "{A} confesses to {B}, who turns {A:them} down flat.",
    { w: 2, pref: "high", love: true, req: (X, a, b) => X.compat(a, b) && X.single(a) && X.rel(a, b) >= 25 && X.rel(b, a) < 15,
      fx: (X, a, b, c, ev) => { X.add(a, b, -35); X.mem(a, "rejected", { b }); ev.kind = "heartbreak"; } }),
  R(2, "{A} protege a {B} durante toda la noche.", "{A} watches over {B} all night long.",
    { w: 2, love: true, req: (X, a, b) => X.partners(a, b), fx: (X, a, b) => X.both(a, b, 8) }),
  R(2, "{A} y {B} se prometen salir juntos de esto.", "{A} and {B} promise to make it out together.",
    { w: 2, love: true, req: (X, a, b) => X.partners(a, b), fx: (X, a, b) => X.both(a, b, 10) }),
  R(3, "{C} coquetea con {B}, y {A} lo ve todo.", "{C} flirts with {B}, and {A} sees everything.",
    { w: 4, love: true, req: (X, a, b, c) => X.partners(a, b) && c && X.compat(c, b) && X.single(c),
      fx: (X, a, b, c) => { X.add(a, c, -55); X.add(a, b, -15); X.add(c, b, 15); X.mem(a, "jealous", { b: c }); } }),
  R(2, "{A} rompe con {B}. Nadie se lo esperaba.", "{A} breaks up with {B}. Nobody saw it coming.",
    { love: true, req: (X, a, b) => X.partners(a, b) && (X.avg(a, b) < 65 || Math.random() < 0.25),
      fx: (X, a, b, c, ev) => { X.split(a, b); X.both(a, b, -35); X.mem(a, "breakup", { b }); X.mem(b, "breakup", { b: a }); ev.kind = "heartbreak"; } }),
  // ---- triángulos amorosos ----
  R(3, "{A} se da cuenta de que se está enamorando de {B}… pero {B} está con {C}.", "{A} realizes {A:they} is falling for {B}… but {B} is with {C}.",
    { w: 2, love: true, req: (X, a, b, c) => c && X.single(a) && X.partners(b, c) && X.compat(a, b) && X.rel(a, b) > 15 && !X.memHas(a, "crush", b),
      fx: (X, a, b) => { X.add(a, b, 25); X.mem(a, "crush", { b }); } }),
  R(3, "{A} y {B} se besan a escondidas. {C} no sospecha nada.", "{A} and {B} kiss in secret. {C} suspects nothing.",
    { w: 4, love: true, req: (X, a, b, c) => c && X.partners(b, c) && X.compat(a, b) && X.rel(a, b) >= 35 && X.rel(b, a) >= 25,
      fx: (X, a, b, c, ev) => { X.both(a, b, 20); X.add(b, c, -12); X.mem(a, "affair", { b }); X.mem(b, "affair", { b: a }); ev.kind = "love"; } }),
  R(3, "{A} descubre que {B} le engaña con {C}.", "{A} finds out {B} is cheating on {A:them} with {C}.",
    { w: 8, love: true, req: (X, a, b, c) => c && X.partners(a, b) && X.memHas(b, "affair", c),
      fx: (X, a, b, c, ev) => { X.add(a, b, -60); X.add(a, c, -75); X.mem(a, "cheated", { b }); ev.kind = "heartbreak"; if (Math.random() < 0.6) { X.split(a, b); X.mem(a, "breakup", { b }); } } }),
  R(3, "{B} tiene que elegir entre {A} y {C}… y elige a {C}.", "{B} has to choose between {A} and {C}… and chooses {C}.",
    { w: 5, love: true, req: (X, a, b, c) => c && X.partners(a, b) && X.single(c) && X.compat(b, c) && X.rel(b, c) > X.rel(b, a) && X.rel(c, b) >= 30,
      fx: (X, a, b, c, ev) => { X.split(a, b); X.couple(b, c); X.add(a, b, -45); X.add(a, c, -55); X.mem(a, "breakup", { b }); X.mem(a, "jealous", { b: c }); ev.kind = "heartbreak"; } }),
  R(3, "{B} tiene que elegir entre {A} y {C}… y se queda con {A}. {C} se marcha sin decir nada.", "{B} has to choose between {A} and {C}… and stays with {A}. {C} walks away in silence.",
    { w: 3, love: true, req: (X, a, b, c) => c && X.partners(a, b) && X.single(c) && X.rel(c, b) >= 40 && X.rel(b, a) >= X.rel(b, c),
      fx: (X, a, b, c, ev) => { X.both(a, b, 15); X.add(c, b, -20); X.mem(c, "rejected", { b }); ev.kind = "heartbreak"; } }),
  R(3, "Cegad{A:o} por los celos, {A} acaba con {C}, que le había robado a {B}.", "Blinded by jealousy, {A} kills {C}, who had stolen {B} away.",
    { w: 8, k: [2], by: [0], love: true, req: (X, a, b, c) => c && (X.memHas(a, "jealous", c) || X.memHas(a, "cheated", b)) && X.rel(a, c) <= -40 && !X.sameSide(a, c) && !X.partners(a, c) && (X.partners(b, c) || X.memHas(b, "affair", c)),
      fx: (X, a, b) => { X.add(b, a, -70); X.mem(b, "attacked", { b: a }); } }),
  R(3, "{A} y {C} se baten en duelo por {B}. {C} no lo cuenta.", "{A} and {C} duel over {B}. {C} doesn't make it.",
    { w: 3, k: [2], by: [0], love: true, req: (X, a, b, c) => c && X.rel(a, b) >= 45 && X.rel(c, b) >= 45 && X.rel(a, c) < 0 && !X.sameSide(a, c) && !X.partners(a, c) && !X.partners(c, b) && X.compat(a, b) && X.compat(c, b) }),
  R(3, "{A} se lanza a salvar a {B}, aunque {B} eligió a {C}. No sobrevive.", "{A} throws {A:themselves} in to save {B}, even though {B} chose {C}. {A} doesn't survive.",
    { w: 2, k: [0], love: true, req: (X, a, b, c) => c && (X.memHas(a, "crush", b) || X.memHas(a, "rejected", b)) && X.partners(b, c) && X.rel(a, b) >= 40,
      fx: (X, a, b, c, ev) => { X.mem(b, "sacrificed", { b: a }); ev.kind = "sacrifice"; } }),
  R(2, "Cada noche aparece una flor junto a {B}. Nadie sabe que es cosa de {A}.", "Every night a flower appears next to {B}. Nobody knows it's {A}.",
    { w: 1.5, love: true, req: (X, a, b) => X.memHas(a, "crush", b) || (X.single(a) && X.compat(a, b) && X.rel(a, b) >= 40 && X.rel(b, a) < 20), fx: (X, a, b) => { X.add(b, a, 12); } }),
  R(2, "{B} descubre que las flores eran de {A}. Se queda sin palabras.", "{B} finds out the flowers were from {A}. {B} is speechless.",
    { w: 1, love: true, req: (X, a, b) => X.single(b) && X.compat(a, b) && X.memHas(a, "crush", b) && X.rel(a, b) >= 50, fx: (X, a, b) => { X.add(b, a, 35); } }),
  // ---- poco probables, pero pueden pasar ----
  R(2, "{A} y {B}, que se odiaban, acaban besándose en mitad de una pelea.", "{A} and {B}, who hated each other, end up kissing mid-fight.",
    { w: 0.5, love: true, req: (X, a, b) => X.compat(a, b) && X.single(a) && X.single(b) && X.avg(a, b) <= -25 && !X.memHas(a, "lost", b) && !X.memHas(b, "lost", a),
      fx: (X, a, b, c, ev) => { X.couple(a, b); X.mem(a, "love", { b }); X.mem(b, "love", { b: a }); ev.kind = "love"; } }),
  R(2, "{A} y {B} lo dejaron hace días… y vuelven a estar juntos.", "{A} and {B} broke up days ago… and they're back together.",
    { w: 3, love: true, req: (X, a, b) => X.single(a) && X.single(b) && X.memHas(a, "breakup", b) && X.avg(a, b) > -10,
      fx: (X, a, b, c, ev) => { X.couple(a, b); ev.kind = "love"; } }),
  R(2, "{A} le pide matrimonio a {B} con un anillo hecho de alambre. Dice que sí.", "{A} proposes to {B} with a ring made of wire. {B} says yes.",
    { w: 0.6, love: true, req: (X, a, b) => X.partners(a, b) && X.avg(a, b) >= 80, fx: (X, a, b, c, ev) => { X.both(a, b, 15); X.mem(a, "love", { b }); ev.kind = "love"; } }),
  R(2, "{A} y {B} descubren que se conocían de niños. No pueden creerlo.", "{A} and {B} discover they knew each other as kids. They can't believe it.",
    { w: 0.4, req: (X, a, b) => X.avg(a, b) > -20, fx: (X, a, b) => X.both(a, b, 35) }),
  R(2, "{A} le salva la vida a {B}, su peor enemig{B:o}, sin pensarlo.", "{A} saves the life of {B}, {A:their} worst enemy, without thinking.",
    { w: 0.6, req: (X, a, b) => X.rel(a, b) <= -40 && !X.has(a, "vengeful"), fx: (X, a, b) => { X.set(b, a, 40); X.add(a, b, 30); X.mem(b, "saved", { b: a }); } }),
  R(2, "{A} y {B} apuestan su comida a piedra, papel o tijera. {A} gana tres veces seguidas.", "{A} and {B} bet their food on rock-paper-scissors. {A} wins three in a row.",
    { w: 0.5, req: (X, a, b) => X.avg(a, b) > -10, fx: (X, a, b) => { X.add(b, a, -5); } }),
  R(2, "{A} reconoce delante de {B} que lo de antes fue culpa suya. {B} le perdona.", "{A} admits to {B} that what happened was {A:their} fault. {B} forgives {A:them}.",
    { w: 1, req: (X, a, b) => (X.memHas(b, "robbed", a) || X.memHas(b, "humiliated", a)) && !X.has(b, "vengeful"), fx: (X, a, b) => { X.set(b, a, 15); X.add(a, b, 10); } }),
  // ---- con muerte ----
  R(2, "{A} se interpone en el golpe destinado a {B} y no lo cuenta.", "{A} steps in front of the blow meant for {B} and doesn't survive.",
    { k: [0], req: (X, a, b) => !X.has(a, "cowardly") && (X.partners(a, b) || X.rel(a, b) >= (X.has(a, "loyal") ? 45 : 60)), fx: (X, a, b, c, ev) => { X.mem(b, "sacrificed", { b: a }); ev.kind = "sacrifice"; } })
];

// Eventos que nacen de la memoria de cada participante.
export const MEMORY_TEXT = {
  // Estado de ánimo
  sad: L("{A} está hundid{A:o}: apenas habla y casi no come.", "{A} is crushed: barely talking and hardly eating."),
  lonely: L("{A} lleva demasiado tiempo sin nadie con quien hablar y la soledad empieza a pesar.", "{A} has gone too long without anyone to talk to, and the loneliness is starting to weigh."),
  lifted: L("Estar con {B} le devuelve las ganas a {A}.", "Being with {B} gives {A} the will to keep going."),
  held: L("{B} ve lo mal que está {A} y no se separa de su lado en toda la noche.", "{B} sees how bad {A} is doing and stays by {A:their} side all night."),
  despair: L("{A} ya no puede con tanto dolor y deja de luchar. No llega a ver el amanecer.", "{A} can't bear the pain any longer and stops fighting. {A} doesn't live to see the dawn."),
  mournLove: L("{A} no deja de pensar en {X}. Su ausencia pesa más que el hambre.", "{A} can't stop thinking about {X}. The loss weighs more than hunger."),
  mournFriend: L("{A} recuerda a {X} y se jura seguir adelante por los dos.", "{A} remembers {X} and swears to keep going for both of them."),
  revengeFor: L("{A} encuentra a {B} y venga la muerte de {X}.", "{A} finds {B} and avenges {X}."),
  revenge: L("{A} no ha olvidado lo que le hizo {B}. Hoy se lo cobra.", "{A} hasn't forgotten what {B} did. Today {B} pays for it."),
  revengeFail: L("{A} intenta vengarse de {B}, pero {B} es más hábil y no le da opción.", "{A} tries to take revenge on {B}, but {B} is more skilled and gives {A:them} no chance.")
};

// Supervivencia: hambre, sed y heridas que empeoran.
export const SURVIVAL_TEXT = {
  forageWater: L("{A} encuentra agua limpia y llena una botella más.", "{A} finds clean water and fills another bottle."),
  forageFood: L("{A} consigue algo de comida y la guarda para después.", "{A} gathers some food and saves it for later."),
  poolWater: L("{A} reparte parte de su agua con {B}.", "{A} shares some of {A:their} water with {B}."),
  poolFood: L("{A} reparte parte de su comida con {B}.", "{A} shares some of {A:their} food with {B}."),
  baseRest: L("{A} descansa en su base y la herida mejora.", "{A} rests at {A:their} base and the wound gets better."),
  woundWorse: L("La herida de {A} empeora: nadie se la ha tratado a tiempo.", "{A}'s wound gets worse: nobody treated it in time."),
  thirst: L("{A} lleva demasiado sin beber y le cuesta mantenerse en pie.", "{A} has gone too long without water and can barely stand."),
  hunger: L("El hambre empieza a pasarle factura a {A}.", "Hunger is starting to take its toll on {A}."),
  drink: L("{A} bebe de su cantimplora y recupera el aliento.", "{A} drinks from {A:their} canteen and catches {A:their} breath."),
  eat: L("{A} se come las provisiones que guardaba.", "{A} eats the supplies {A:they} had been saving."),
  dieWounds: L("{A} no aguanta más sus heridas y se desangra.", "{A} can't hold on any longer and bleeds out."),
  dieThirst: L("{A} muere de sed.", "{A} dies of thirst."),
  dieHunger: L("{A} muere de hambre.", "{A} starves to death."),
  shareWater: L("{A} comparte su agua con {B}.", "{A} shares {A:their} water with {B}."),
  shareFood: L("{A} reparte su comida con {B}.", "{A} splits {A:their} food with {B}."),
  selfMed: L("{A} usa su botiquín y se cura una herida antes de que empeore.", "{A} uses {A:their} med kit to treat a wound before it gets worse."),
  shareMed: L("{A} usa su botiquín para curar a {B}.", "{A} uses {A:their} med kit to patch up {B}."),
  stormHurt: L("La tormenta alcanza a {A}, que sale herid{A:o} por los pelos.", "The storm catches {A}, who gets out wounded by a hair."),
  stormDie: L("La tormenta engulle a {A}. No vuelve a salir.", "The storm swallows {A}. {A} never comes out.")
};

// Cómo se cuenta cada recuerdo en el panel lateral.
export const MEMORY_LABEL = {
  lost: L("Perdió a {X} a manos de {B}", "Lost {X} at {B}'s hands"),
  lostNo: L("Perdió a {X}", "Lost {X}"),
  saved: L("{B} le salvó la vida", "{B} saved {A:their} life"),
  humiliated: L("{B} le humilló en público", "{B} humiliated {A:them} in public"),
  betrayed: L("{B} le traicionó", "{B} betrayed {A:them}"),
  robbed: L("{B} le robó", "{B} robbed {A:them}"),
  attacked: L("{B} intentó matarle", "{B} tried to kill {A:them}"),
  love: L("Se enamoró de {B}", "Fell in love with {B}"),
  rejected: L("{B} le rechazó", "{B} turned {A:them} down"),
  breakup: L("Rompió con {B}", "Broke up with {B}"),
  jealous: L("Vio a {B} coquetear con su pareja", "Saw {B} flirting with {A:their} partner"),
  crush: L("Se enamoró en secreto de {B}", "Secretly fell for {B}"),
  affair: L("Tuvo un romance a escondidas con {B}", "Had a secret affair with {B}"),
  cheated: L("Descubrió que {B} le engañaba", "Found out {B} was cheating"),
  sacrificed: L("{B} dio la vida por salvarle", "{B} gave {B:their} life to save {A:them}"),
  avenged: L("Se vengó de {B}", "Took revenge on {B}"),
  mourned: L("Lloró a {X}", "Mourned {X}")
};

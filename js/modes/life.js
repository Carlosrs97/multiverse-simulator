// Vida interior, memoria, mundo, grupos y narrador.
// El motor lo recibe como extra.life; si no se le pasa, nada de esto ocurre.
// Tokens: {A} {B} {X} personas, {Z} zona, $X texto variable que pone el motor (apodo, arma, tribu, bestia…).
import { L } from "../engine.js";
const V = (...p) => p.map(([es, en]) => L(es, en));

// ---------- Fase 1: personajes con vida interior ----------
// bio: terrenos donde se cumple · night: de noche · crowd: con mucha gente · pets: con animales cerca
export const LIKES = {
  animals: { es: "los animales", en: "animals", pets: true },
  night:   { es: "la noche", en: "the night", night: true },
  heights: { es: "las alturas", en: "heights", bio: ["mountain"] },
  water:   { es: "el agua", en: "water", bio: ["lake", "swamp"] },
  forest:  { es: "el bosque", en: "the woods", bio: ["forest"] },
  ruins:   { es: "las ruinas", en: "ruins", bio: ["ruins", "city"] },
  company: { es: "la compañía", en: "company", crowd: true },
  quiet:   { es: "el silencio", en: "silence", alone: true }
};
export const FEARS = {
  water:   { es: "el agua", en: "water", bio: ["lake", "swamp"] },
  dark:    { es: "la oscuridad", en: "the dark", bio: ["caves"], night: true },
  heights: { es: "las alturas", en: "heights", bio: ["mountain"] },
  insects: { es: "los insectos", en: "insects", bio: ["swamp", "forest"] },
  crowds:  { es: "las multitudes", en: "crowds", crowd: true },
  animals: { es: "los animales", en: "animals", pets: true },
  ruins:   { es: "los edificios en ruinas", en: "ruined buildings", bio: ["ruins", "city", "suburb"] },
  solitude:{ es: "estar solo", en: "being alone", alone: true }
};
export const QUIRKS = V(
  ["habla con su arma", "talks to their weapon"], ["cuenta todo en voz alta", "counts everything out loud"], ["silba cuando tiene miedo", "whistles when scared"],
  ["colecciona piedras bonitas", "collects pretty stones"], ["duerme con un ojo abierto", "sleeps with one eye open"], ["tararea la misma canción", "hums the same song"],
  ["se muerde las uñas", "bites their nails"], ["escribe un diario", "keeps a diary"], ["reza antes de dormir", "prays before sleeping"],
  ["da nombre a todo", "names everything"], ["se ríe en los peores momentos", "laughs at the worst moments"], ["no soporta el desorden", "can't stand a mess"],
  ["siempre tiene hambre", "is always hungry"], ["cuenta chistes malos", "tells bad jokes"], ["guarda una foto de su familia", "keeps a photo of their family"]
);
// Objetivo personal: cambia qué hace y tiene su propio final.
export const GOALS = {
  home:    { es: "Volver a casa con su familia", en: "Get home to their family" },
  glory:   { es: "Que le recuerden como leyenda", en: "Be remembered as a legend" },
  protect: { es: "Proteger a $X", en: "Protect $X" },
  love:    { es: "Encontrar el amor", en: "Find love" },
  wealth:  { es: "Hacerse con algo legendario", en: "Get something legendary" },
  beast:   { es: "Domesticar una criatura", en: "Tame a creature" },
  revenge: { es: "Vengar a $X", en: "Avenge $X" },
  survive: { es: "Sobrevivir, cueste lo que cueste", en: "Survive at any cost" }
};
// Rasgos que se ganan o se pierden con lo vivido (se muestran como los demás rasgos).
export const EARNED = {
  veteran:     { c: "#d7b46a", n: L("Veterano", "Veteran"), d: L("Ha sobrevivido a muchas peleas: pelea mucho mejor.", "Survived many fights: fights much better."), earned: true },
  hero:        { c: "#7fe3a0", n: L("Héroe", "Hero"), d: L("Ha salvado vidas: los demás confían en él y le siguen.", "Has saved lives: others trust and follow them."), earned: true },
  ruthless:    { c: "#d0405a", n: L("Despiadado", "Ruthless"), d: L("Ha matado sin piedad: le temen y nadie se fía.", "Killed without mercy: feared and trusted by no one."), earned: true },
  traumatized: { c: "#8a7fb0", n: L("Traumatizado", "Traumatized"), d: L("Perdió a alguien querido: pesadillas y peor en combate.", "Lost someone dear: nightmares and worse in a fight."), earned: true },
  survivor:    { c: "#ffd76a", n: L("Superviviente", "Survivor"), d: L("Se ha librado de la muerte una y otra vez.", "Has cheated death again and again."), earned: true },
  fearless:    { c: "#ff9f6b", n: L("Valiente", "Brave"), d: L("Dejó atrás su cobardía cuando más hacía falta.", "Left cowardice behind when it mattered most."), earned: true }
};

export const LT = {
  likeHit: V(["{A} disfruta un momento de $X en {Z}. Por un rato se olvida de todo.", "{A} enjoys a moment of $X in {Z}. For a while {A:they} forgets everything."], ["{A} sonríe: $X siempre le ha calmado.", "{A} smiles: $X always calmed {A:them} down."]),
  fearHit: V(["A {A} le paraliza $X. Pasa la fase temblando en {Z}.", "$X paralyses {A}. {A:they} spends the phase shaking in {Z}."], ["{A} intenta disimular su miedo a $X, pero se le nota en todo.", "{A} tries to hide {A:their} fear of $X, but it shows in everything."]),
  fearComic: V(["{A} grita al ver $X y sale corriendo. Los demás no saben si reír o preocuparse.", "{A} screams at $X and runs. The others don't know whether to laugh or worry."]),
  quirk: V(["{A} $X. Nadie se lo comenta.", "{A} $X. No one mentions it."], ["Como siempre, {A} $X.", "As always, {A} $X."]),
  earned: V(["{A} ya no es quien era: ahora es $X.", "{A} is not who {A:they} was: now {A:they} is $X."]),
  lostTrait: V(["{A} deja atrás su cobardía. Hoy ha sido valiente.", "{A} leaves cowardice behind. Today {A:they} was brave."]),
  stress: V(["{A} no soporta lo que ha hecho. Se derrumba y llora durante horas.", "{A} can't bear what {A:they}'s done. {A:they} breaks down and cries for hours."], ["El peso de lo que ha hecho aplasta a {A}. Se aleja de todos.", "The weight of what {A:they}'s done crushes {A}. {A:they} pulls away from everyone."], ["{A} confiesa a gritos lo que ha hecho. Ya no puede guardarlo.", "{A} screams out what {A:they} did. {A:they} can't keep it in anymore."]),
  panic: V(["Rodead{A:o} de enemigos en {Z}, {A} entra en pánico y huye sin mirar atrás.", "Surrounded by enemies in {Z}, {A} panics and flees without looking back."], ["{A} se bloquea por el pánico. Por suerte, nadie se da cuenta.", "{A} freezes in panic. Luckily, no one notices."]),
  fury: V(["La muerte de {X} enciende algo en {A}. Ahora solo quiere sangre.", "{X}'s death lights something in {A}. Now {A:they} only wants blood."]),
  nightmare: V(["{A} se despierta gritando el nombre de {B}.", "{A} wakes up screaming {B}'s name."], ["{A} sueña otra vez con la muerte de {B}.", "{A} dreams again of {B}'s death."]),
  funeral: V(["{A} y {B} entierran a {X} en {Z}. Se prometen no olvidarle.", "{A} and {B} bury {X} in {Z}. They promise never to forget."], ["{A} levanta un pequeño túmulo para {X}. {B} deja una flor encima.", "{A} raises a small cairn for {X}. {B} leaves a flower on top."]),
  burial: V(["{A} entierra a {X} con sus propias manos.", "{A} buries {X} with {A:their} own hands."]),
  inherit: V(["{A} recoge las cosas de {X}. Es lo único que le queda de {X}.", "{A} gathers {X}'s things. It's all {A:they} has left of them."]),
  goalDone: V(["{A} lo ha conseguido: $X. Pase lo que pase, ya ha cumplido.", "{A} did it: $X. Whatever happens now, {A:they} has fulfilled it."]),
  // últimas palabras
  lastLove: V(["\"Dile a {B} que lo siento\".", "\"Tell {B} I'm sorry.\""], ["\"{B}… lo siento\".", "\"{B}… I'm sorry.\""], ["\"Cuida de {B} por mí\".", "\"Look after {B} for me.\""]),
  lastPet: V(["\"Cuidad de $X\".", "\"Look after $X.\""]),
  lastKiller: V(["\"Esto no acaba aquí, {B}\".", "\"This doesn't end here, {B}.\""], ["\"Te estaré esperando, {B}\".", "\"I'll be waiting for you, {B}.\""], ["\"¿Por qué, {B}?\"", "\"Why, {B}?\""]),
  lastHome: V(["\"Solo quería volver a casa\".", "\"I just wanted to go home.\""], ["\"Mamá…\"", "\"Mom…\""]),
  lastComic: V(["\"Bueno… ha estado bien\".", "\"Well… that was fun.\""], ["\"Ni siquiera tenía hambre\".", "\"I wasn't even hungry.\""], ["\"Esto lo cuento y no me creen\".", "\"Nobody's going to believe this.\""])
};

// ---------- Fase 2: memoria y consecuencias ----------
export const SECRETS = {
  theft:   { es: "robó a un aliado", en: "stole from an ally" },
  betray:  { es: "mató a un aliado a traición", en: "murdered an ally" },
  cheat:   { es: "fue infiel", en: "cheated on their partner" },
  hoard:   { es: "esconde comida al grupo", en: "hides food from the group" },
  murder:  { es: "mató a alguien que no le hizo nada", en: "killed someone who did them no harm" },
  bitten:  { es: "oculta una mordedura", en: "hides a bite" }
};
export const MT2 = {
  discover: V(["{A} descubre el secreto de {B}: $X.", "{A} discovers {B}'s secret: {B:they} $X."], ["{A} lo ha visto todo: {B} $X. Y {B} no lo sabe.", "{A} saw everything: {B} $X. And {B} doesn't know."]),
  blackmail: V(["{A} chantajea a {B}: o le da lo que lleva, o todos sabrán que $X.", "{A} blackmails {B}: hand it over, or everyone learns that {B:they} $X."], ["\"Sé lo que hiciste\", le dice {A} a {B}. {B} paga por su silencio.", "\"I know what you did,\" {A} tells {B}. {B} pays for {A:their} silence."]),
  expose: V(["{A} cuenta a todos que {B} $X. Nadie vuelve a mirar igual a {B}.", "{A} tells everyone that {B} $X. No one looks at {B} the same way again."]),
  silence: V(["{A} sabe que {B} $X, pero decide callar. {B} le debe una.", "{A} knows {B} $X, but stays quiet. {B} owes {A:them} one."]),
  debtPay: V(["{A} no olvida que {B} le salvó la vida: le da su comida sin dudar.", "{A} hasn't forgotten {B} saved {A:their} life: gives {A:their} food without hesitation."], ["{A} paga su deuda con {B}: le cubre la espalda toda la noche.", "{A} repays {A:their} debt to {B}: covers {B:their} back all night."]),
  debtBetray: V(["{A} mata a {B}, la persona que un día le salvó. Nadie lo olvidará.", "{A} kills {B}, the person who once saved {A:them}. No one will forget it."]),
  vow: V(["Sobre el cuerpo de {X}, {A} jura vengarse de {B}.", "Over {X}'s body, {A} swears revenge on {B}."]),
  vowDone: V(["{A} cumple su juramento: {X} ha sido vengad{X:o}.", "{A} keeps {A:their} vow: {X} has been avenged."]),
  rumor: V(["{A} va diciendo que {B} planea traicionar a los suyos. Es mentira, pero hay quien se lo cree.", "{A} spreads that {B} plans to betray their own. It's a lie, but some believe it."], ["{A} se inventa una historia sobre {B}. Corre como la pólvora.", "{A} makes up a story about {B}. It spreads like wildfire."]),
  placeMourn: V(["{A} vuelve a {Z}, donde cayó {X}. Se queda en silencio un largo rato.", "{A} returns to {Z}, where {X} fell. {A:they} stays silent for a long while."]),
  nickname: V(["Desde hoy, todos llaman a {A} \"$X\".", "From today, everyone calls {A} \"$X\"."], ["Corre la voz: {A} ya es \"$X\".", "Word spreads: {A} is now \"$X\"."]),
  weaponName: V(["El arma de {A} ya tiene nombre: \"$X\". Ha probado demasiada sangre.", "{A}'s weapon now has a name: \"$X\". It's tasted too much blood."]),
  weaponInherit: V(["{A} se queda con \"$X\", el arma de {B}. Con ella hereda su fama.", "{A} takes \"$X\", {B}'s weapon. With it comes its fame."])
};
// Apodos según lo que hace cada uno. El motor añade el nombre de la zona o del animal donde toca.
export const NICKS = {
  killer:  { m: [["el Carnicero", "the Butcher"], ["el Verdugo", "the Executioner"], ["el Lobo", "the Wolf"]], f: [["la Carnicera", "the Butcher"], ["la Sanguinaria", "the Bloodthirsty"], ["la Loba", "the She-wolf"]] },
  traitor: { m: [["el Traidor", "the Traitor"], ["la Víbora", "the Viper"]], f: [["la Traidora", "the Traitor"], ["la Víbora", "the Viper"]] },
  saver:   { m: [["el Ángel", "the Angel"], ["el Protector", "the Protector"]], f: [["el Ángel", "the Angel"], ["la Protectora", "the Protector"]] },
  escape:  { m: [["el Inmortal", "the Immortal"], ["el Gato", "the Cat"]], f: [["la Inmortal", "the Immortal"], ["la Gata", "the Cat"]] },
  tamer:   { m: [["el Domador", "the Tamer"], ["el Amigo de las Bestias", "the Beastfriend"]], f: [["la Domadora", "the Tamer"], ["la Amiga de las Bestias", "the Beastfriend"]] },
  comic:   { m: [["el Gafe", "the Jinx"], ["el Payaso", "the Clown"]], f: [["la Gafe", "the Jinx"], ["la Payasa", "the Clown"]] },
  beast:   { m: [["el Matabestias", "the Beastslayer"]], f: [["la Matabestias", "the Beastslayer"]] }
};
export const WEAPON_NAMES = ["Colmillo", "Viuda", "Susurro", "Último Aliento", "Sombra", "Promesa", "Ceniza", "Lamento", "Aguijón", "Silencio", "Medianoche", "Desgarro"];

// ---------- Fase 3: mundo vivo ----------
export const WEATHER = {
  sun:   { es: "Sol", en: "Sun", c: "#ffd23f", w: 3 },
  rain:  { es: "Lluvia", en: "Rain", c: "#5fb3ff", w: 2, thirst: -9 },
  fog:   { es: "Niebla", en: "Fog", c: "#b8c4d0", w: 1.4, attack: 0.6 },
  heat:  { es: "Ola de calor", en: "Heatwave", c: "#ff7a3c", w: 1, thirst: 0.6 },
  snow:  { es: "Nevada", en: "Snowfall", c: "#e6f2ff", w: 0.8, hunger: 0.4, move: 0.5 },
  storm: { es: "Tormenta eléctrica", en: "Thunderstorm", c: "#c78bff", w: 0.8, lightning: true },
  wind:  { es: "Vendaval", en: "Gale", c: "#9fd8cb", w: 0.8, move: 0.7 },
  moon:  { es: "Luna llena", en: "Full moon", c: "#f2f2d0", w: 0.7, myth: 3, mad: 2, love: 1.5 }
};
export const WT = {
  start: V(["El día amanece con $X.", "The day dawns with $X."]),
  lightning: V(["Un rayo cae sobre {Z} y alcanza a {A}.", "Lightning strikes {Z} and hits {A}."]),
  lightningMiss: V(["Un rayo cae a pocos metros de {A} en {Z}. Se le quedan los pelos de punta.", "Lightning strikes a few meters from {A} in {Z}. {A:their} hair stands on end."]),
  fogAmbush: V(["Con la niebla, {A} no ve a {B} hasta que lo tiene encima.", "In the fog, {A} doesn't see {B} until it's too late."]),
  moonMad: V(["La luna llena pone a {A} muy raro. Aúlla. Nadie sabe por qué.", "The full moon makes {A} act strange. {A:they} howls. No one knows why."]),
  noise: V(["El ruido de la pelea en {Z} atrae a {A}.", "The noise of the fight in {Z} draws {A} in."])
};
// Eventos de cada tiempo. n: personas · fx: qué pasa (wound herida, die muerte, water agua, food comida,
// up/down ánimo, bond une a los dos, lose pierde algo, xp sube nivel, hide se esconde) · w: lo frecuente que es
const W1 = (es, en, fx, o = {}) => ({ t: L(es, en), n: o.n || 1, fx, w: o.w || 1, kind: o.kind || null, bio: o.bio || null });
export const WEATHER_EV = {
  sun: [
    W1("{A} se tumba al sol un rato. Es lo más parecido a unas vacaciones que va a tener.", "{A} lies in the sun for a while. It's the closest thing to a holiday {A:they}'ll get.", "up"),
    W1("{A} se quema la nariz con el sol. Le duele hasta pensar.", "{A} gets a sunburnt nose. Even thinking hurts.", "down", { kind: "comic" }),
    W1("Con el buen tiempo, {A} seca la ropa y repara su equipo.", "With good weather, {A} dries {A:their} clothes and fixes {A:their} gear.", "xp"),
    W1("{A} y {B} aprovechan el sol para pescar juntos en silencio.", "{A} and {B} use the sunny day to fish together in silence.", "bond", { n: 2 })
  ],
  rain: [
    W1("{A} deja la cantimplora al aire y la llena con la lluvia.", "{A} leaves the canteen out and fills it with rain.", "water"),
    W1("{A} resbala en el barro y rueda cuesta abajo. Se levanta cubiert{A:o} de pies a cabeza.", "{A} slips in the mud and rolls downhill. {A:they} gets up covered head to toe.", "down", { kind: "comic" }),
    W1("{A} y {B} se refugian bajo la misma roca mientras llueve. Acaban contándose su vida.", "{A} and {B} shelter under the same rock in the rain. They end up telling each other their lives.", "bond", { n: 2 }),
    W1("La lluvia borra las huellas de {A}. Nadie puede seguirle hoy.", "The rain washes away {A}'s tracks. Nobody can follow {A:them} today.", "hide"),
    W1("Un arroyo crece de golpe con la lluvia y arrastra las cosas de {A}.", "A stream swells suddenly in the rain and sweeps away {A}'s things.", "lose", { bio: ["forest", "meadow", "swamp", "lake"] }),
    W1("La riada sorprende a {A} en {Z}. El agua se lo lleva.", "A flash flood catches {A} in {Z}. The water takes {A:them}.", "die", { w: 0.15, bio: ["lake", "swamp", "meadow"] }),
    W1("{A} baila bajo la lluvia como si no hubiera nadie mirando. Y no hay nadie mirando.", "{A} dances in the rain as if no one were watching. No one is.", "up", { kind: "comic" })
  ],
  fog: [
    W1("{A} se pierde en la niebla y da vueltas en círculo durante horas.", "{A} gets lost in the fog and walks in circles for hours.", "down", { kind: "comic" }),
    W1("En la niebla, {A} ve una silueta que le sigue. Cuando se gira, no hay nadie.", "In the fog, {A} sees a figure following {A:them}. When {A:they} turns, there's no one.", "down"),
    W1("{A} aprovecha la niebla para pasar sin ser visto por delante de todos.", "{A} uses the fog to slip past everyone unseen.", "hide"),
    W1("{A} y {B} chocan de frente en la niebla. Tras el susto, se echan a reír.", "{A} and {B} bump into each other in the fog. After the scare, they burst out laughing.", "bond", { n: 2, kind: "comic" }),
    W1("{A} cae por un desnivel que la niebla escondía.", "{A} falls down a drop hidden by the fog.", "wound", { bio: ["mountain", "caves", "ruins"] })
  ],
  heat: [
    W1("El calor agota a {A}, que se desmaya a la sombra de un árbol.", "The heat drains {A}, who faints in the shade of a tree.", "wound"),
    W1("{A} jura ver un lago en mitad del desierto. Es un espejismo.", "{A} swears {A:they} sees a lake in the middle of the desert. It's a mirage.", "down", { kind: "comic", bio: ["desert", "meadow"] }),
    W1("{A} encuentra un pozo fresco en pleno calor. Bebe hasta hartarse.", "{A} finds a cool well in the heat. {A:they} drinks until full.", "water"),
    W1("El calor no perdona: {A} cae deshidratad{A:o} en {Z}.", "The heat shows no mercy: {A} collapses, dehydrated, in {Z}.", "die", { w: 0.12, bio: ["desert"] }),
    W1("{A} fríe un huevo en una roca para demostrar que se puede. Se puede.", "{A} fries an egg on a rock to prove it can be done. It can.", "food", { kind: "comic" }),
    W1("{A} y {B} se reparten la única sombra en kilómetros. Nace una tregua extraña.", "{A} and {B} share the only shade for miles. A strange truce is born.", "bond", { n: 2 })
  ],
  snow: [
    W1("{A} y {B} acaban en una guerra de bolas de nieve. Por un rato vuelven a ser niños.", "{A} and {B} end up in a snowball fight. For a while they're kids again.", "bond", { n: 2, kind: "comic" }),
    W1("Las huellas de {A} en la nieve le delatan. Ahora todos saben dónde está.", "{A}'s footprints in the snow give {A:them} away. Now everyone knows where {A:they} is.", "down"),
    W1("A {A} se le congelan los dedos. No siente las manos.", "{A}'s fingers freeze. {A:they} can't feel {A:their} hands.", "wound"),
    W1("{A} construye un muñeco de nieve y le pone nombre. Le habla por las noches.", "{A} builds a snowman and names it. {A:they} talks to it at night.", "up", { kind: "comic" }),
    W1("{A} derrite nieve en una lata y tiene agua para días.", "{A} melts snow in a can and has water for days.", "water"),
    W1("El frío vence a {A} durante la noche en {Z}.", "The cold beats {A} during the night in {Z}.", "die", { w: 0.12, bio: ["mountain", "caves"] }),
    W1("{A} y {B} duermen espalda con espalda para no congelarse.", "{A} and {B} sleep back to back so they don't freeze.", "bond", { n: 2 })
  ],
  storm: [
    W1("Un árbol cae junto a {A} con la tormenta. Un paso más y no lo cuenta.", "A tree crashes down beside {A} in the storm. One more step and {A:they}'d be gone.", "down", { bio: ["forest", "meadow"] }),
    W1("{A} y {B} pasan la tormenta juntos en una cueva, viendo caer los rayos.", "{A} and {B} ride out the storm together in a cave, watching the lightning.", "bond", { n: 2 }),
    W1("Los truenos no dejan dormir a {A} en toda la noche.", "The thunder keeps {A} awake all night.", "down"),
    W1("{A} se esconde mientras la tormenta borra cualquier ruido.", "{A} hides while the storm drowns out every sound.", "hide"),
    W1("Un rayo parte una roca y deja al descubierto un escondite. {A} lo aprovecha.", "Lightning splits a rock and uncovers a stash. {A} takes it.", "food")
  ],
  wind: [
    W1("El viento le arranca a {A} la mochila y la manda colina abajo.", "The wind rips {A}'s backpack away and sends it downhill.", "lose", { kind: "comic" }),
    W1("El refugio de {A} sale volando con una ráfaga. Se queda mirando el cielo.", "{A}'s shelter blows away in a gust. {A:they} just stares at the sky.", "down", { kind: "comic" }),
    W1("El viento trae a {A} el olor de una hoguera lejana: sabe dónde hay gente.", "The wind carries the smell of a distant fire to {A}: now {A:they} knows where people are.", "xp"),
    W1("Una ráfaga tira a {A} de una roca.", "A gust throws {A} off a rock.", "wound", { bio: ["mountain", "ruins", "desert"] }),
    W1("{A} sujeta a {B} cuando el viento casi le lanza al vacío.", "{A} grabs {B} when the wind almost throws {B:them} off the edge.", "bond", { n: 2 })
  ],
  moon: [
    W1("Bajo la luna llena, {A} jura que se ha convertido en lobo. Se pasa la noche aullando.", "Under the full moon, {A} swears {A:they}'s turned into a wolf. {A:they} spends the night howling.", "up", { kind: "comic" }),
    W1("La luna llena ilumina todo: {A} ve venir a cualquiera desde lejos.", "The full moon lights everything: {A} can see anyone coming from far away.", "xp"),
    W1("{A} y {B} se quedan mirando la luna en silencio. Algo cambia entre ellos.", "{A} and {B} stare at the moon in silence. Something changes between them.", "bond", { n: 2 }),
    W1("Con tanta luz, {A} no consigue esconderse.", "With so much light, {A} can't find anywhere to hide.", "down"),
    W1("Algo aúlla a la luna cerca de {A}. No es un lobo.", "Something howls at the moon near {A}. It isn't a wolf.", "down")
  ]
};
// Rasgo del mundo: uno por partida, cambia el ambiente entero.
export const WORLD = {
  drought:   { es: "Año de sequía", en: "Year of drought", d: L("El agua escasea en todas partes.", "Water is scarce everywhere."), water: 0.5 },
  plenty:    { es: "Tierra fértil", en: "Fertile land", d: L("Hay comida y agua de sobra.", "There's food and water to spare."), water: 1.4, food: 1.5 },
  beasts:    { es: "Tierra de bestias", en: "Land of beasts", d: L("Animales y criaturas por todas partes.", "Animals and creatures everywhere."), pets: 3, beast: true },
  redmoon:   { es: "Luna roja", en: "Red moon", d: L("Una luna roja que despierta lo antiguo y lo peor de cada uno.", "A red moon that wakes ancient things and the worst in people."), myth: 3, lethal: 1.2 },
  winter:    { es: "Invierno eterno", en: "Endless winter", d: L("El frío no se va nunca.", "The cold never leaves."), food: 0.7, weather: "snow" },
  cursed:    { es: "Tierra maldita", en: "Cursed land", d: L("Pasan cosas que nadie sabe explicar.", "Things happen that no one can explain."), rare: 3 },
  peace:     { es: "Tiempos tranquilos", en: "Quiet times", d: L("Al principio nadie quiere pelear.", "At first nobody wants to fight."), lethal: 0.8 },
  legends:   { es: "Era de leyendas", en: "Age of legends", d: L("Objetos legendarios escondidos por todo el mapa.", "Legendary items hidden all over the map."), relic: 3 }
};
export const WORLD_T = V(["Este mundo tiene algo especial: $X.", "This world has something special: $X."]);
// Lugares especiales: uno o dos por mapa, solo en ciertos terrenos.
export const PLACES = {
  temple:  { es: "Templo olvidado", en: "Forgotten temple", bio: ["ruins", "forest", "mountain", "caves"], icon: "star" },
  spring:  { es: "Manantial curativo", en: "Healing spring", bio: ["forest", "meadow", "lake", "mountain"], icon: "water" },
  tower:   { es: "Torre del vigía", en: "Watchtower", bio: ["mountain", "meadow", "ruins", "city"], icon: "binoculars" },
  vault:   { es: "Cámara del tesoro", en: "Treasure vault", bio: ["ruins", "caves", "city", "desert"], icon: "coin" },
  shrine:  { es: "Altar maldito", en: "Cursed altar", bio: ["swamp", "caves", "ruins", "forest"], icon: "grudge" },
  bunker:  { es: "Búnker sellado", en: "Sealed bunker", bio: ["city", "suburb", "desert"], icon: "base", modes: ["zombis"] }
};
export const PT = {
  temple: V(["{A} reza en el templo de {Z}. Sale con una calma que no tenía.", "{A} prays at the temple in {Z}. {A:they} comes out with a calm {A:they} didn't have."]),
  spring: V(["{A} se baña en el manantial de {Z}. Las heridas se cierran.", "{A} bathes in the spring in {Z}. The wounds close."]),
  tower:  V(["Desde la torre de {Z}, {A} ve dónde está cada uno.", "From the tower in {Z}, {A} sees where everyone is."]),
  vault:  V(["{A} fuerza la cámara del tesoro de {Z}. Dentro hay algo legendario.", "{A} breaks into the treasure vault in {Z}. There's something legendary inside."]),
  vaultEmpty: V(["{A} llega a la cámara del tesoro de {Z}. Alguien se le adelantó.", "{A} reaches the treasure vault in {Z}. Someone got there first."]),
  shrine: V(["{A} toca el altar maldito de {Z}. Algo le sigue desde entonces.", "{A} touches the cursed altar in {Z}. Something follows {A:them} ever since."]),
  shrineGift: V(["El altar de {Z} acepta la ofrenda de {A} y le devuelve un regalo.", "The altar in {Z} accepts {A}'s offering and returns a gift."]),
  bunker: V(["{A} abre el búnker sellado de {Z}: comida, agua y armas para semanas.", "{A} opens the sealed bunker in {Z}: food, water and weapons for weeks."])
};
// Bestia legendaria: recorre el mapa y se gana un nombre si mata.
export const BEAST = {
  arena: [["Lobo gigante", "Giant wolf"], ["Oso pardo", "Grizzly bear"], ["Jabalí enorme", "Huge boar"]],
  zombis: [["Caminante gigante", "Giant walker"], ["Perro rabioso", "Rabid dog"]],
  casas: [["Lobo gigante", "Giant wolf"], ["Oso de las cavernas", "Cave bear"], ["Lagarto de pantano", "Swamp lizard"]]
};
export const BEAST_NAMES = ["Colmillo Negro", "la Bestia de {Z}", "Garra Roja", "el Viejo Tuerto", "Sombra Gris", "Diente Partido"];
export const BT = {
  appear: V(["Algo grande ronda {Z}: un $X. Nadie quiere cruzarse con él.", "Something big roams {Z}: a $X. Nobody wants to cross its path."]),
  kill: V(["$X sale de la nada en {Z} y acaba con {A}.", "$X comes out of nowhere in {Z} and kills {A}."]),
  hurt: V(["$X ataca a {A} en {Z}. Escapa, pero con un buen zarpazo.", "$X attacks {A} in {Z}. {A:they} escapes, but badly clawed."]),
  named: V(["Ya nadie lo llama bestia: lo llaman $X.", "Nobody calls it a beast anymore: they call it $X."]),
  slain: V(["{A} se enfrenta a $X en {Z} y lo mata. Su nombre correrá de boca en boca.", "{A} faces $X in {Z} and kills it. {A:their} name will be on everyone's lips."]),
  flee: V(["{A} y $X se miran en {Z}. {A} retrocede muy despacio… y sale vivo.", "{A} and $X stare at each other in {Z}. {A} backs away very slowly… and lives."])
};

// ---------- Fase 4: grupos y política ----------
export const TRIBE_A = [["Lobos", "Wolves"], ["Cuervos", "Ravens"], ["Hijos", "Children"], ["Sombras", "Shadows"], ["Halcones", "Hawks"], ["Guardianes", "Wardens"], ["Errantes", "Wanderers"], ["Colmillos", "Fangs"]];
export const TRIBE_B = [["del Alba", "of the Dawn"], ["de Ceniza", "of Ash"], ["de la Niebla", "of the Mist"], ["del Río", "of the River"], ["de Hierro", "of Iron"], ["de la Luna", "of the Moon"], ["del Norte", "of the North"], ["Salvajes", "Untamed"]];
export const GT = {
  tribe: V(["{A}, {B} y los suyos se dan un nombre: \"$X\". Ya no son una alianza, son una tribu.", "{A}, {B} and their people give themselves a name: \"$X\". Not an alliance anymore, a tribe."]),
  leader: V(["{A} se convierte en líder de $X. Nadie se opone.", "{A} becomes leader of $X. Nobody objects."]),
  coup: V(["{A} desafía a {B} delante de todos y se queda con el mando de $X.", "{A} challenges {B} in front of everyone and takes command of $X."]),
  exile: V(["$X vota y {A} queda fuera. Se marcha solo, jurando que volverá.", "$X votes and {A} is out. {A:they} leaves alone, swearing to return."]),
  trialForgive: V(["$X juzga a {A} por traición. {B} pide clemencia y le perdonan.", "$X puts {A} on trial for treason. {B} pleads for mercy and {A:they}'s forgiven."]),
  trialPunish: V(["$X juzga a {A} por traición. Le castigan y le quitan todo.", "$X puts {A} on trial for treason. {A:they}'s punished and stripped of everything."]),
  trialExecute: V(["$X juzga a {A} por traición. La sentencia es la muerte.", "$X puts {A} on trial for treason. The sentence is death."]),
  truce: V(["{A} y {B} pactan una tregua entre sus grupos: nadie se toca durante unos días.", "{A} and {B} agree a truce between their groups: hands off for a few days."]),
  truceBreak: V(["{A} rompe la tregua con el grupo de {B}. Ya no hay vuelta atrás.", "{A} breaks the truce with {B}'s group. There's no going back."]),
  trade: V(["{A} y {B} cambian comida por material entre sus grupos. Todos salen ganando.", "{A} and {B} trade food for gear between their groups. Everyone wins."]),
  // exclusivos
  sponsor: V(["El público adora a {A}: un patrocinador le manda un regalo.", "The audience loves {A}: a sponsor sends a gift."], ["{A} es el favorito del público. Cae un paquete del cielo para {A:them}.", "{A} is the crowd's favourite. A parcel falls from the sky for {A:them}."]),
  trap: V(["Hace demasiado que no pasa nada: los organizadores sueltan una trampa en {Z}.", "Nothing has happened for too long: the organizers spring a trap in {Z}."]),
  mercs: V(["{A} contrata una compañía de mercenarios para {hA}. Cuesta caro, pero el ejército crece.", "{A} hires a mercenary company for {hA}. It's costly, but the army grows."]),
  revolt: V(["Los campesinos de {hA} se rebelan contra los impuestos. {A} pierde tierras.", "{hA}'s peasants revolt against taxes. {A} loses land."]),
  council: V(["{A} nombra a {B} consejero de {hA}. Su influencia crece.", "{A} names {B} counsellor of {hA}. {B:their} influence grows."]),
  hideBite: V(["{A} esconde la mordedura bajo la manga. No se lo dice a nadie.", "{A} hides the bite under {A:their} sleeve. Tells no one."]),
  biteFound: V(["{B} descubre que {A} está mordido. Tiene que decidir qué hacer.", "{B} finds out {A} is bitten. {B:they} has to decide what to do."]),
  biteMercy: V(["{B} no puede hacerlo: deja que {A} se marche y se despide.", "{B} can't do it: lets {A} leave and says goodbye."]),
  biteEnd: V(["{B} hace lo que hay que hacer con {A} antes de que se transforme.", "{B} does what must be done to {A} before {A:they} turns."]),
  raiders: V(["Una banda de saqueadores para a {A} en {Z} y le cobra peaje.", "A raider gang stops {A} in {Z} and charges a toll."]),
  raidersJoin: V(["Los saqueadores ven algo en {A} y le invitan a unirse. Acepta.", "The raiders see something in {A} and invite {A:them} to join. {A:they} accepts."]),
  radio: V(["La radio de {A} capta una voz: \"Hay un refugio en {Z}\". Puede ser verdad. O una trampa.", "{A}'s radio picks up a voice: \"There's a shelter in {Z}.\" Could be true. Or a trap."])
};

// ---------- Fase 5: narrador, partida, crónica y logros ----------
export const NARRATORS = {
  epic:  { es: "Épico", en: "Epic", d: L("Busca los grandes momentos: clímax, duelos y criaturas.", "Goes for big moments: climaxes, duels and creatures."), lethal: 1, rare: 1.5, myth: 2 },
  cruel: { es: "Cruel", en: "Cruel", d: L("Castiga a quien va ganando y no da respiro.", "Punishes whoever is winning and gives no respite."), lethal: 1.25, cruel: true },
  chaos: { es: "Caótico", en: "Chaotic", d: L("Todo puede pasar en cualquier momento.", "Anything can happen at any moment."), lethal: 1, chaos: true, rare: 2.5 },
  calm:  { es: "Tranquilo", en: "Calm", d: L("Más relaciones y aventuras; menos muertes.", "More relationships and adventures; fewer deaths."), lethal: 0.7 }
};
export const NT = {
  calm: V(["Tras tanta sangre, llega un respiro.", "After so much blood, a breather."]),
  tense: V(["Demasiada calma. Algo está a punto de pasar.", "Too quiet. Something is about to happen."]),
  cruel: V(["El destino se fija en {A}, que iba ganando.", "Fate turns its eye on {A}, who was winning."])
};
// Modificadores de partida (se eligen en Ajustes).
export const MODS = {
  wounded:  { es: "Todos empiezan heridos", en: "Everyone starts wounded" },
  hungry:   { es: "Sin provisiones", en: "No supplies" },
  couples:  { es: "Todos en pareja", en: "Everyone paired up" },
  beasts:   { es: "Bestias por todas partes", en: "Beasts everywhere" },
  relics:   { es: "Lluvia de legendarios", en: "Legendary rain" },
  night:    { es: "Noche eterna", en: "Endless night" }
};
// Logros: se guardan entre partidas en el navegador.
export const ACHIEVEMENTS = {
  pacifist: { es: "Pacifista: gana sin matar a nadie", en: "Pacifist: win without killing anyone" },
  pet:      { es: "Mejor amigo: gana con su animal al lado", en: "Best friend: win with their animal alongside" },
  myth:     { es: "Leyenda viva: gana con una criatura mítica", en: "Living legend: win with a mythical creature" },
  couple:   { es: "Juntos hasta el final: gana una pareja", en: "Together to the end: a couple wins" },
  massacre: { es: "Matanza: 5 o más bajas de una persona", en: "Massacre: 5 or more kills by one person" },
  nick:     { es: "Con apodo: gana alguien con apodo", en: "Nicknamed: someone with a nickname wins" },
  underdog: { es: "Contra todo pronóstico: gana alguien de nivel 1-2", en: "Against all odds: a level 1-2 character wins" },
  beast:    { es: "Matabestias: alguien caza a la bestia", en: "Beastslayer: someone slays the beast" },
  legend:   { es: "Reliquia: gana alguien con un objeto legendario", en: "Relic: someone with a legendary item wins" },
  bet:      { es: "Ojo clínico: aciertas tu apuesta", en: "Sharp eye: your bet wins" },
  goal:     { es: "Misión cumplida: el ganador cumple su objetivo", en: "Mission accomplished: the winner fulfils their goal" },
  traitor:  { es: "Puñal en la espalda: gana un traidor", en: "Backstab: a traitor wins" }
};

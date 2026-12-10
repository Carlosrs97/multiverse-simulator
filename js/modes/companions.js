// Animales domesticables, estrategias de cada personaje y objetos legendarios.
// El motor lee esto a través de extra.comp; si no se le pasa, nada de esto ocurre.
// En los textos: {A}, {B}, {C} son personas; $N es el nombre del animal y $K su especie con artículo.
import { L } from "../engine.js";

// ---------- animales ----------
// guard: probabilidad de defender a su dueño de un ataque · pow: fuerza que suma en una pelea
// hunt: probabilidad por fase de traer comida · scout: avisa de emboscadas y a veces encuentra objetos
// mount: permite huir de un ataque · comfort: levanta el ánimo · tame: lo difícil que es domesticarlo (0-1)
// bio: dónde se encuentra · w: lo frecuente que es
export const PETS = {
  wolf:  { es: "Lobo",    en: "Wolf",   k: L("el lobo", "the wolf"),        c: "#9aa6b8", guard: 0.4,  pow: 1.5, hunt: 0.35, scout: 0.1,  tame: 0.45, bio: ["forest", "mountain", "caves"], w: 1,   modes: ["mapa", "casasMapa", "zombis"] },
  dog:   { es: "Perro",   en: "Dog",    k: L("el perro", "the dog"),        c: "#d9a066", guard: 0.32, pow: 1,   hunt: 0.2,  scout: 0.25, tame: 0.15, comfort: 4, bio: ["city", "suburb", "ruins", "meadow"], w: 1.6, modes: ["mapa", "casasMapa", "zombis"] },
  hawk:  { es: "Halcón",  en: "Hawk",   k: L("el halcón", "the hawk"),      c: "#c9a46a", guard: 0.08, pow: 0.3, hunt: 0.3,  scout: 0.45, tame: 0.5,  bio: ["mountain", "desert", "meadow"], w: 0.9, modes: ["mapa", "casasMapa"] },
  horse: { es: "Caballo", en: "Horse",  k: L("el caballo", "the horse"),    c: "#a0714a", guard: 0.05, pow: 0.5, mount: 0.35, tame: 0.35, bio: ["meadow", "desert", "suburb"], w: 1,   modes: ["mapa", "casasMapa", "zombis"] },
  bear:  { es: "Oso",     en: "Bear",   k: L("el oso", "the bear"),         c: "#7a5236", guard: 0.55, pow: 3,   hunt: 0.25, tame: 0.8,  bio: ["forest", "mountain", "caves"], w: 0.25, modes: ["mapa", "casasMapa"] },
  cat:   { es: "Gato",    en: "Cat",    k: L("el gato", "the cat"),         c: "#e0c060", guard: 0.02, pow: 0,   hunt: 0.1,  scout: 0.05, tame: 0.2, comfort: 6, bio: ["city", "suburb", "ruins"], w: 0.8, modes: ["mapa", "zombis"] },
  raven: { es: "Cuervo",  en: "Raven",  k: L("el cuervo", "the raven"),     c: "#5a5f7a", guard: 0.03, pow: 0,   scout: 0.35, tame: 0.4, bio: ["ruins", "forest", "swamp"], w: 0.5, modes: ["casasMapa", "mapa"] },
  // Criaturas mitológicas: rarísimas, muy difíciles de domar y con poderes propios (myth).
  phoenix: { es: "Fénix",   en: "Phoenix", k: L("el fénix", "the phoenix"), c: "#ff8a3d", myth: "revive", guard: 0.2, pow: 1.5, comfort: 6, tame: 0.75, bio: ["desert", "mountain", "ruins"], w: 0.015, modes: ["mapa", "casasMapa"] },
  griffin: { es: "Grifo",   en: "Griffin", k: L("el grifo", "the griffin"), c: "#e0b44a", myth: "fly", guard: 0.35, pow: 2.5, scout: 0.45, mount: 0.5, hunt: 0.3, tame: 0.8, bio: ["mountain", "meadow"], w: 0.015, modes: ["mapa", "casasMapa"] },
  dragon:  { es: "Dragón",  en: "Dragon",  k: L("el dragón", "the dragon"), c: "#d8344d", myth: "fire", guard: 0.6, pow: 4, hunt: 0.4, tame: 0.9, bio: ["mountain", "caves", "ruins"], w: 0.015, modes: ["mapa", "casasMapa"] },
  unicorn: { es: "Unicornio", en: "Unicorn", k: L("el unicornio", "the unicorn"), c: "#e7d6ff", myth: "heal", guard: 0.15, pow: 1, mount: 0.4, comfort: 8, tame: 0.8, bio: ["forest", "meadow", "lake"], w: 0.015, modes: ["mapa", "casasMapa"] },
  whitestag: { es: "Ciervo blanco", en: "White stag", k: L("el ciervo blanco", "the white stag"), c: "#f2f2e6", myth: "guide", guard: 0.05, pow: 0, scout: 0.5, comfort: 8, tame: 0.85, bio: ["forest", "meadow", "suburb"], w: 0.015, modes: ["zombis", "mapa"] },
  boar:  { es: "Jabalí",  en: "Boar",   k: L("el jabalí", "the boar"),      c: "#8a6a50", guard: 0.35, pow: 1.5, hunt: 0.15, tame: 0.6, bio: ["forest", "swamp"], w: 0.4, modes: ["mapa"] }
};
export const MYTH_NAMES = ["Ignis", "Aurora", "Valkar", "Selene", "Ébano", "Zafiro", "Nímbor", "Astra", "Fénrir", "Ámbar"];
export const PET_NAMES = ["Sombra", "Trueno", "Luna", "Colmillo", "Ceniza", "Brisa", "Niebla", "Rayo", "Garra", "Bruma", "Canela", "Tizón", "Duna", "Eco", "Humo", "Lince", "Pimienta", "Rocío", "Sable", "Tormenta", "Bellota", "Cometa", "Fantasma", "Mostaza", "Galleta", "Orión", "Kira", "Toby", "Nala", "Thor"];

// ---------- estrategias ----------
// Cada persona empieza con una estrategia según su personalidad. Cuando la situación aprieta
// (heridas, hambre, final de la partida) cambia de plan y lo cuenta.
export const STRATS = {
  hunter:      { es: "Cazador",     en: "Hunter",      c: "#ff6b5b", d: L("Busca a los demás y ataca a los más débiles.", "Seeks others out and goes after the weakest.") },
  hider:       { es: "Escondido",   en: "Hider",       c: "#8fa3c0", d: L("Evita a la gente y espera a que los demás se maten.", "Avoids people and waits for the others to kill each other.") },
  social:      { es: "Diplomático", en: "Diplomat",    c: "#5fd38a", d: L("Hace alianzas y busca protección en grupo.", "Builds alliances and seeks safety in numbers.") },
  gatherer:    { es: "Recolector",  en: "Gatherer",    c: "#7ed46b", d: L("Acumula agua, comida y material antes que nada.", "Stockpiles water, food and gear above all.") },
  explorer:    { es: "Explorador",  en: "Explorer",    c: "#ffc247", d: L("Recorre el mapa buscando objetos raros.", "Roams the map hunting for rare items.") },
  camper:      { es: "Atrincherado",en: "Entrenched",  c: "#c9a46a", d: L("Levanta una base y la defiende sin moverse.", "Builds a base and defends it without moving.") },
  opportunist: { es: "Oportunista", en: "Opportunist", c: "#c78bff", d: L("Se arrima al más fuerte y le traiciona cuando conviene.", "Sticks to the strongest and betrays them when it pays.") },
  tamer:       { es: "Domador",     en: "Tamer",       c: "#d9a066", d: L("Busca animales para domesticarlos y que le protejan.", "Looks for animals to tame and protect them.") },
  // planes temporales
  recover:     { es: "Recuperarse", en: "Recovering",  c: "#ff9f43", d: L("Malherido: evita peleas y busca refugio o aliados.", "Badly hurt: avoids fights and seeks shelter or allies."), temp: true },
  forage:      { es: "Buscar comida", en: "Foraging",  c: "#4fb0ff", d: L("Sin provisiones: va donde haya agua y comida.", "Out of supplies: heads where water and food are."), temp: true },
  endgame:     { es: "Ir a por todas", en: "All in",   c: "#ff4b3a", d: L("Quedan pocos: ya no se esconde, va a ganar.", "Few are left: no more hiding, it's time to win."), temp: true }
};
const STRAT_W = {
  hunter: { aggressive: 4, vengeful: 2, strong: 2, ambitious: 2 },
  hider: { cowardly: 5, clumsy: 1.5, wise: 0.8 },
  social: { charismatic: 4, kind: 2, romantic: 2, loyal: 2 },
  gatherer: { wise: 3, kind: 1, cunning: 1 },
  explorer: { lucky: 3, ambitious: 1, clumsy: 1 },
  camper: { loyal: 1, wise: 1, strong: 1, cowardly: 1.5 },
  opportunist: { treacherous: 5, cunning: 3, ambitious: 1 },
  tamer: { kind: 2.5, wise: 1, lucky: 1 }
};
export function pickStrat(traits) {
  const opts = Object.entries(STRAT_W).map(([k, w]) => [k, 1 + traits.reduce((s, t) => s + (w[t] || 0), 0)]);
  let r = Math.random() * opts.reduce((s, o) => s + o[1], 0);
  for (const [k, w] of opts) { r -= w; if (r <= 0) return k; }
  return "social";
}

// ---------- objetos legendarios (raros de encontrar) ----------
// pow: fuerza en combate. El resto tiene efectos propios en el motor:
// armor: para golpes mortales (y a veces se rompe) · cloak: te esconde de una emboscada
// amulet: te salva de una muerte segura una vez · elixir: cura heridas, enfermedad, hambre y sed de golpe
// nightvision: más fuerte de noche
const SPECIAL_BASE = {
  legend:      { c: "#ffd76a", pow: 3,   rare: true },
  crossbow:    { c: "#d0a060", pow: 2.5, rare: true },
  armor:       { c: "#b8c4d8", rare: true },
  cloak:       { c: "#6f8a5a", rare: true },
  amulet:      { c: "#e86fd0", rare: true },
  elixir:      { c: "#7fe3d4", rare: true },
  nightvision: { c: "#7cff8a", rare: true }
};
const NAMES = {
  arena: {
    legend: ["Espada legendaria", "Legendary sword", "La mejor arma del mapa: +3 en combate.", "The best weapon on the map: +3 in a fight."],
    crossbow: ["Ballesta de repetición", "Repeating crossbow", "Dispara tres veces seguidas: +2,5 en combate.", "Fires three times in a row: +2.5 in a fight."],
    armor: ["Armadura de bronce", "Bronze armour", "Para golpes mortales; con suerte aguanta más de uno.", "Stops deadly blows; with luck it holds for more than one."],
    cloak: ["Capa de camuflaje", "Camouflage cloak", "Te vuelve casi invisible ante una emboscada.", "Makes you nearly invisible to an ambush."],
    amulet: ["Amuleto antiguo", "Ancient amulet", "Te salva de una muerte segura… una sola vez.", "Saves you from certain death… once."],
    elixir: ["Elixir", "Elixir", "Cura todas las heridas, la enfermedad, el hambre y la sed.", "Heals every wound, illness, hunger and thirst."],
    nightvision: ["Gafas de visión nocturna", "Night-vision goggles", "De noche pelea mucho mejor.", "Fights much better at night."]
  },
  zombis: {
    legend: ["Katana", "Katana", "Afilada como ninguna: +3 en combate.", "Sharper than anything: +3 in a fight."],
    crossbow: ["Escopeta", "Shotgun", "+2,5 en combate… pero el ruido atrae caminantes.", "+2.5 in a fight… but the noise draws walkers."],
    armor: ["Chaleco antibalas", "Bulletproof vest", "Para golpes, balas y mordiscos mortales.", "Stops deadly blows, bullets and bites."],
    cloak: ["Abrigo de vísceras", "Gut coat", "Cubierto de tripas de caminante, pasas desapercibido.", "Covered in walker guts, you go unnoticed."],
    amulet: ["Medalla de la suerte", "Lucky medal", "Te salva de una muerte segura… una sola vez.", "Saves you from certain death… once."],
    elixir: ["Antibiótico militar", "Military antibiotic", "Cura heridas, infecciones, hambre y sed de golpe.", "Cures wounds, infection, hunger and thirst at once."],
    nightvision: ["Visor nocturno militar", "Military night visor", "De noche pelea mucho mejor.", "Fights much better at night."]
  }
};
export const specialItems = (mode) => {
  const n = NAMES[mode] || NAMES.arena, out = {};
  for (const [id, b] of Object.entries(SPECIAL_BASE)) out[id] = { ...b, es: n[id][0], en: n[id][1], use: L(n[id][2], n[id][3]) };
  return out;
};
export const SPECIAL_IDS = Object.keys(SPECIAL_BASE);

// ---------- textos ----------
const V = (...pairs) => pairs.map(([es, en]) => L(es, en));
export const CT = {
  // domesticar
  tame: V(
    ["{A} se gana poco a poco la confianza de $K salvaje. Le llama $N y desde hoy no se separan.", "{A} slowly earns the trust of a wild $K. {A:they} names it $N, and from now on they're inseparable."],
    ["{A} comparte su comida con $K herido. Cuando se recupera, $N decide quedarse con {A:them}.", "{A} shares food with a wounded $K. Once it recovers, $N decides to stay."],
    ["$K le sigue a {A} durante horas. Al final {A} se rinde: se llamará $N.", "$K follows {A} for hours. Eventually {A} gives in: its name will be $N."]
  ),
  tameFail: V(
    ["{A} intenta acercarse a $K salvaje, pero se escapa en cuanto le ve.", "{A} tries to approach a wild $K, but it bolts the moment it sees {A:them}."],
    ["{A} pasa la tarde intentando domesticar a $K. Solo consigue que le roben la comida.", "{A} spends the afternoon trying to tame a $K. All {A:they} gets is {A:their} food stolen."]
  ),
  tameHurt: V(["$K salvaje no quería amigos: {A} acaba con un buen mordisco.", "The wild $K did not want friends: {A} ends up badly bitten."]),
  tameDie: V(["{A} intenta domesticar a $K salvaje. Mala idea.", "{A} tries to tame a wild $K. Bad idea."]),
  // utilidad del animal
  hunt: V(["$N, $K de {A}, vuelve con una presa entre los dientes.", "$N, {A}'s $K, comes back with prey in its jaws."], ["$N caza algo para {A}. Hoy se come caliente.", "$N hunts something for {A}. Hot food tonight."]),
  scoutFind: V(["$N, $K de {A}, le lleva hasta un alijo escondido.", "$N, {A}'s $K, leads {A:them} to a hidden stash."]),
  comfort: V(["$N se acurruca junto a {A}. Por un rato, todo parece menos malo.", "$N curls up next to {A}. For a while, everything seems less bad."], ["{A} le habla a $N de su casa. $N escucha como nadie.", "{A} tells $N about home. $N listens like no one else."]),
  petFight: V(["$N, $K de {A}, se lanza a por {B} sin dudarlo.", "$N, {A}'s $K, lunges at {B} without hesitation."]),
  // defensa
  petGuard: V(["{A} va a por {B}, pero $N, $K de {B}, se le echa encima y le obliga a huir herido.", "{A} goes for {B}, but $N, {B}'s $K, leaps on {A:them} and forces {A:them} to flee, wounded."]),
  petDies: V(["$N, $K de {B}, se interpone entre {A} y su dueño. {B} sobrevive; $N no.", "$N, {B}'s $K, gets between {A} and its owner. {B} survives; $N doesn't."]),
  petWarn: V(["$N, $K de {B}, gruñe a tiempo: {B} ve venir a {A} y se escapa.", "$N, {B}'s $K, growls just in time: {B} sees {A} coming and escapes."]),
  horseFlee: V(["{B} salta a lomos de $N y deja a {A} atrás al galope.", "{B} leaps onto $N and gallops away from {A}."]),
  partnerSaves: V(["{A} va a matar a {B}, pero {C} aparece de la nada y defiende a su pareja. {A} huye.", "{A} is about to kill {B}, but {C} appears out of nowhere to defend {C:their} partner. {A} flees."], ["{C} se pone delante de {B}: \"Tendrás que pasar por encima de mí\". {A} se lo piensa y se marcha.", "{C} steps in front of {B}: \"You'll have to go through me.\" {A} thinks twice and leaves."]),
  allySaves: V(["{C} llega justo a tiempo para salvar a {B} de {A}. La alianza se cuida.", "{C} arrives just in time to save {B} from {A}. The alliance looks after its own."]),
  partnerDies: V(["{C} se interpone entre {A} y {B}. Recibe el golpe que era para su pareja.", "{C} throws {C:themselves} between {A} and {B}, taking the blow meant for {C:their} partner."]),
  allyDies: V(["{C} da la vida para que {B} pueda escapar de {A}.", "{C} gives {C:their} life so {B} can escape {A}."]),
  armor: V(["{A} golpea a {B} con todo, pero la armadura aguanta.", "{A} hits {B} with everything, but the armour holds."]),
  armorBreak: V(["{B} sobrevive al ataque de {A}, aunque su armadura queda destrozada.", "{B} survives {A}'s attack, though the armour is wrecked."]),
  cloak: V(["{A} pasa a dos metros de {B} sin verle. La capa hace su trabajo.", "{A} walks two meters from {B} without seeing {B:them}. The cloak does its job."]),
  amulet: V(["Cuando todo parecía perdido para {A}, el amuleto brilla y se rompe. Ha sobrevivido.", "When all seemed lost for {A}, the amulet glows and shatters. {A:they} survived."]),
  elixir: V(["{A} bebe el elixir. En minutos, las heridas se cierran y vuelve a sentirse entero.", "{A} drinks the elixir. Within minutes the wounds close and {A:they} feels whole again."]),
  // criaturas mitológicas
  tameMyth: V(["Nadie se lo creerá: {A} encuentra $K herido entre las rocas, lo cura y $K le acepta. Le llama $N.", "No one will believe it: {A} finds a wounded $K among the rocks, heals it, and the creature accepts {A:them}. {A:they} names it $N."], ["$K desciende frente a {A}, le mira largo rato… y se inclina. Desde hoy, $N es suyo.", "$K descends in front of {A}, studies {A:them} for a long time… and bows. From today, $N is {A:theirs}."]),
  tameMythFail: V(["{A} ve a $K a lo lejos. Cuando parpadea, ya no está. Nadie le cree.", "{A} glimpses $K in the distance. One blink and it's gone. Nobody believes {A:them}."]),
  revive: V(["{A} cae… y $N, $K, arde sobre su cuerpo. De las llamas, {A} se levanta con vida.", "{A} falls… and $N the $K bursts into flame over {A:their} body. From the fire, {A} rises alive."]),
  dragonFire: V(["$N, $K de {A}, escupe fuego sobre {B}. Apenas sale con vida.", "$N, {A}'s $K, breathes fire on {B}. {B:they} barely survives."], ["$N, $K de {A}, sobrevuela la zona y {B} huye despavorid{B:o}, chamuscad{B:o}.", "$N, {A}'s $K, swoops over the area and {B} flees in terror, singed."]),
  dragonKill: V(["$N, $K de {A}, reduce a {B} a cenizas.", "$N, {A}'s $K, turns {B} to ashes."]),
  unicornHeal: V(["$N, $K, toca a {A} con su cuerno. Las heridas se cierran solas.", "$N the $K touches {A} with its horn. The wounds close on their own."]),
  griffinFly: V(["{A} vuela a lomos de $N, $K, y lo ve todo desde el cielo.", "{A} flies on the back of $N the $K and sees everything from the sky."]),
  stagGuide: V(["$N, $K, guía a {A} entre las ruinas hasta un lugar seguro lleno de provisiones.", "$N the $K guides {A} through the ruins to a safe place full of supplies."]),
  // encuentros con criaturas salvajes
  basilisk: V(["Un basilisco sale de la oscuridad de {Z}. {A} lo mira a los ojos y se convierte en piedra.", "A basilisk crawls out of the dark in {Z}. {A} meets its gaze and turns to stone."]),
  basiliskEsc: V(["Un basilisco acecha en {Z}. {A} cierra los ojos a tiempo y escapa a tientas.", "A basilisk lurks in {Z}. {A} shuts {A:their} eyes just in time and escapes by feel."]),
  siren: V(["Un canto imposible sale del agua de {Z}. {A} camina hacia él y no vuelve a salir.", "An impossible song rises from the water in {Z}. {A} walks toward it and never comes back."]),
  sirenSaved: V(["Un canto sale del agua de {Z} y {A} camina hacia él como en trance. {B} le saca a rastras justo a tiempo.", "A song rises from the water in {Z} and {A} walks toward it in a trance. {B} drags {A:them} out just in time."]),
  spirit: V(["Un espíritu del bosque aparece en {Z}. Quienes están allí despiertan curados y descansados.", "A forest spirit appears in {Z}. Everyone there wakes up healed and rested."]),
  sphinxWin: V(["Una esfinge cierra el paso a {A} en {Z} con un acertijo. {A} lo resuelve y la esfinge le entrega un tesoro.", "A sphinx blocks {A}'s way in {Z} with a riddle. {A} solves it and the sphinx hands over a treasure."]),
  sphinxLose: V(["Una esfinge le plantea un acertijo a {A} en {Z}. {A} falla y escapa con un zarpazo en la espalda.", "A sphinx asks {A} a riddle in {Z}. {A} gets it wrong and escapes with a claw mark down {A:their} back."]),
  troll: V(["Un gigante de piedra despierta en {Z} y aplasta a {A}.", "A stone giant wakes in {Z} and crushes {A}."]),
  trollEsc: V(["Un gigante de piedra despierta en {Z}. {A} escapa por los pelos, malherid{A:o}.", "A stone giant wakes in {Z}. {A} escapes by a hair, badly hurt."]),
  bigWalker: V(["Un caminante enorme, de más de dos metros, sale de entre los coches de {Z} y atrapa a {A}.", "A huge walker, over two meters tall, lurches out from the cars in {Z} and catches {A}."]),
  bigWalkerEsc: V(["Un caminante gigantesco aparece en {Z}. {A} le clava un hierro en el ojo y sale corriendo.", "A gigantic walker appears in {Z}. {A} drives an iron bar into its eye and runs."]),
  // estrategias: al cambiar de plan
  toRecover: V(["{A} está demasiado herido para pelear. Decide esconderse y curarse.", "{A} is too hurt to fight. {A:they} decides to hide and recover."], ["{A} cambia de plan: primero sobrevivir, luego ya se verá.", "{A} changes plans: survive first, the rest can wait."]),
  toForage: V(["{A} se queda sin provisiones y lo deja todo para buscar comida y agua.", "{A} runs out of supplies and drops everything to find food and water."]),
  toEndgame: V(["Quedan pocos. {A} sale de su escondite: ha llegado el momento de ir a por todas.", "Few remain. {A} leaves {A:their} hiding place: it's time to go all in."], ["{A} hace cuentas: si quiere ganar, tiene que atacar ya.", "{A} does the math: to win, {A:they} has to strike now."]),
  backToPlan: V(["{A} se siente mejor y vuelve a su plan.", "{A} feels better and returns to {A:their} plan."])
};

// Encuentros con criaturas salvajes: muy raros. bio: dónde; modes: en qué universos.
export const MYTH_ENC = [
  { id: "basilisk", bio: ["caves", "ruins"], modes: ["mapa", "casasMapa"] },
  { id: "siren", bio: ["lake", "swamp"], modes: ["mapa", "casasMapa"] },
  { id: "spirit", bio: ["forest"], modes: ["mapa", "casasMapa"] },
  { id: "sphinx", bio: ["desert", "ruins"], modes: ["mapa", "casasMapa"] },
  { id: "troll", bio: ["mountain"], modes: ["mapa", "casasMapa"] },
  { id: "bigWalker", bio: ["city", "suburb", "ruins"], modes: ["zombis"] }
];

// Rasgos de personalidad. Cada participante tiene 1 o 2. El motor los lee en
// engine.js (busca "rasgo") para cambiar afinidades, qué eventos le tocan,
// quién gana los duelos y quién se libra de la muerte.
import { L } from "./engine.js";

export const TRAITS = {
  kind:        { c: "#5fd38a", n: L("Amable", "Kind"),             d: L("Hace amistades con facilidad y le cuesta matar.", "Makes friends easily and hates to kill."), vs: "aggressive" },
  aggressive:  { c: "#ff5a3c", n: L("Agresivo", "Aggressive"),      d: L("Busca pelea, discute y ataca más a menudo.", "Picks fights, argues and attacks more often."), vs: "kind" },
  charismatic: { c: "#ffb347", n: L("Carismático", "Charismatic"),  d: L("Los demás le cogen cariño rápido. Bueno en diplomacia.", "Others warm to them fast. Good at diplomacy.") },
  romantic:    { c: "#ff5fa2", n: L("Romántico", "Romantic"),       d: L("Se enamora con facilidad y vive más historias de amor.", "Falls in love easily and gets more love stories.") },
  vengeful:    { c: "#c0392b", n: L("Rencoroso", "Vengeful"),       d: L("Nunca olvida una ofensa y se venga antes.", "Never forgets a slight and seeks revenge sooner."), vs: "kind" },
  treacherous: { c: "#9b59b6", n: L("Traicionero", "Treacherous"),  d: L("Rompe alianzas y apuñala a sus aliados.", "Breaks alliances and stabs allies in the back."), vs: "loyal" },
  loyal:       { c: "#4fb0ff", n: L("Leal", "Loyal"),               d: L("Nunca traiciona y daría la vida por los suyos.", "Never betrays and would die for their people."), vs: "treacherous" },
  cunning:     { c: "#4ee0c8", n: L("Astuto", "Cunning"),           d: L("Roba, tiende trampas y a veces esquiva la muerte.", "Steals, sets traps and sometimes dodges death.") },
  strong:      { c: "#ff8a5c", n: L("Fuerte", "Strong"),            d: L("Gana más duelos y batallas.", "Wins more duels and battles."), vs: "cowardly" },
  cowardly:    { c: "#a3b1ff", n: L("Cobarde", "Cowardly"),         d: L("Huye de las peleas: ataca poco, pero también pierde los duelos.", "Runs from fights: rarely attacks, but loses duels too."), vs: "strong" },
  lucky:       { c: "#ffd23f", n: L("Afortunado", "Lucky"),         d: L("Se libra de muertes seguras más de una vez.", "Escapes certain death more than once."), vs: "clumsy" },
  clumsy:      { c: "#b59a6a", n: L("Torpe", "Clumsy"),             d: L("Sufre más accidentes.", "Has more accidents."), vs: "lucky" },
  ambitious:   { c: "#e3c88f", n: L("Ambicioso", "Ambitious"),      d: L("Quiere más: oro, guerras y poder para su casa.", "Wants more: gold, wars and power for their house.") },
  wise:        { c: "#c7d1e0", n: L("Sabio", "Wise"),               d: L("Aprende rápido: sube de nivel el doble con el entrenamiento.", "Learns fast: training levels them up twice as much.") }
};
export const TRAIT_IDS = Object.keys(TRAITS);

// Da 1 o 2 rasgos compatibles al azar.
export function randomTraits() {
  const ids = TRAIT_IDS.slice().sort(() => Math.random() - 0.5);
  const out = [ids[0]];
  if (Math.random() < 0.6) { const b = ids.find((t) => t !== ids[0] && TRAITS[ids[0]].vs !== t && TRAITS[t].vs !== ids[0]); if (b) out.push(b); }
  return out;
}

export const ESCAPE_TEXT = {
  alone: L("Por un instante parecía el final, pero {A} se libra por los pelos.", "For a moment it looked like the end, but {A} escapes by a hair."),
  attack: L("{A} va a por {B}, pero {B} esquiva el golpe de milagro y huye.", "{A} goes for {B}, but {B} dodges the blow by a miracle and flees."),
  shield: L("{A} se lanza contra {B}, pero el escudo de {B} detiene el golpe. El escudo queda destrozado.", "{A} lunges at {B}, but {B}'s shield stops the blow. The shield is wrecked."),
  spotted: L("Con sus prismáticos, {B} ve venir a {A} desde lejos y se escabulle a tiempo.", "Through {B:their} binoculars, {B} spots {A} coming from far away and slips off in time.")
};

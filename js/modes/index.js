// Registro de universos. Para añadir uno nuevo: crea su archivo en esta
// carpeta siguiendo el formato de arena.js y añádelo aquí.
import { arena } from "./arena.js";
import { casas } from "./casas.js";
import { mapa } from "./mapa.js";

export const MODES = { arena, casas, mapa };
export { REL, MEMORY_TEXT, MEMORY_LABEL, SURVIVAL_TEXT } from "./relations.js";
export { FINALE } from "./finale.js";

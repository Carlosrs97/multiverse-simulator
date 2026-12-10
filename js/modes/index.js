// Registro de universos. Para añadir uno nuevo: crea su archivo en esta
// carpeta siguiendo el formato de arena.js y añádelo aquí.
import { arena } from "./arena.js";
import { casas } from "./casas.js";
import { mapa } from "./mapa.js";
import { casasMapa } from "./casas-mapa.js";
import { zombis } from "./zombis.js";

// Cada universo puede tener su versión con mapa (se activa en Ajustes → Mapa).
arena.mapVariant = "mapa";
casas.mapVariant = "casasMapa";
export const MODES = { arena, casas, zombis, mapa, casasMapa };
export { REL, MEMORY_TEXT, MEMORY_LABEL, SURVIVAL_TEXT } from "./relations.js";
export { FINALE } from "./finale.js";
export { ARCS, ARC_TAGS, ARC_NAMES, ILLNESS } from "./arcs.js";
export * as COMP from "./companions.js";
export * as LIFE from "./life.js";

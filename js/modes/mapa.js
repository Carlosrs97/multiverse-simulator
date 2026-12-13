// Mapa abierto (experimental) — la Arena sobre un mapa generado al azar.
// · Zonas con bioma (bosque, lago, montaña…). Solo interactúa quien está en la misma zona.
// · Cada fase la gente se mueve; los aliados y compañeros se mueven juntos.
// · Una tormenta se va cerrando y empuja a todos hacia el mismo sitio.
// · Se pueden levantar bases, que protegen y pueden ser destruidas.
// · No hay eventos fijos: en su lugar, eventos globales al azar.
// En el texto, {Z} es la zona donde pasa el evento.
import { T, L } from "../engine.js";
import { arena } from "./arena.js";

export const BIOMES = {
  forest:   { c: "#2f6b3a", n: L("Bosque", "Forest") },
  meadow:   { c: "#6f8f3a", n: L("Pradera", "Meadow") },
  lake:     { c: "#2c6fa6", n: L("Lago", "Lake") },
  swamp:    { c: "#3f5a4a", n: L("Pantano", "Swamp") },
  mountain: { c: "#6d6a73", n: L("Montaña", "Mountain") },
  ruins:    { c: "#7a5c46", n: L("Ruinas", "Ruins") },
  desert:   { c: "#b08a4a", n: L("Desierto", "Desert") },
  caves:    { c: "#45404f", n: L("Cuevas", "Caves") }
};
// Nombres propios por bioma (ES, EN). Si se acaban, se numeran.
const DEFAULT_NAMES = {
  forest: [["Bosque Sombrío","Shadow Wood"],["Pinar","Pine Wood"],["Arboleda Vieja","Old Grove"],["Robledal","Oak Grove"],["Bosque Musgoso","Mossy Woods"],["Hayedo","Beech Wood"],["Bosque Quemado","Burnt Woods"],["Espesura","Thicket"],["Bosque Alto","Tall Woods"],["Sotobosque","Underwood"]],
  meadow: [["Pradera Alta","High Meadow"],["Campo Abierto","Open Field"],["Llanura Dorada","Golden Plain"],["Prado Verde","Green Pasture"],["Colinas Suaves","Rolling Hills"],["Campo de Flores","Flower Field"],["Vega","Lowland"],["Pastizal","Grassland"]],
  lake: [["Lago Plateado","Silver Lake"],["Lago Hondo","Deep Lake"],["Laguna Azul","Blue Lagoon"],["Orilla Norte","North Shore"],["Bahía Tranquila","Still Bay"],["Islote","Islet"],["Cascada","Waterfall"],["Ensenada","Inlet"]],
  swamp: [["Ciénaga","Bog"],["Pantano Negro","Black Swamp"],["Marisma","Marsh"],["Charcas","Mud Pools"],["Manglar","Mangroves"],["Lodazal","Mire"]],
  mountain: [["Pico Gris","Grey Peak"],["Risco Alto","High Crag"],["Paso Helado","Frozen Pass"],["Cumbre","Summit"],["Desfiladero","Gorge"],["Peñascos","Boulders"],["Ladera","Hillside"],["Cresta","Ridge"]],
  ruins: [["Ruinas Viejas","Old Ruins"],["Ciudad Caída","Fallen City"],["Torre Rota","Broken Tower"],["Templo Hundido","Sunken Temple"],["Fábrica Abandonada","Abandoned Factory"],["Búnker","Bunker"]],
  desert: [["Dunas","Dunes"],["Llano Seco","Dry Flats"],["Cañón Rojo","Red Canyon"],["Salinas","Salt Flats"],["Erial","Wasteland"],["Mesa","Mesa"]],
  caves: [["Cuevas Hondas","Deep Caves"],["Gruta","Grotto"],["Galerías","Tunnels"],["Sima","Chasm"],["Caverna Azul","Blue Cavern"],["Cueva del Eco","Echo Cave"]]
};
const BIO_W = { forest: 3, meadow: 2, mountain: 2, lake: 1.2, swamp: 1, ruins: 1.5, desert: 1, caves: 1 };

// Mapa por regiones: semillas de bioma y cada casilla toma la más cercana.
export function genMap(n, NAMES = DEFAULT_NAMES, opts = {}) {
  // opts.weights: peso de cada bioma (cuáles salen y cuánto); opts.first: bioma garantizado.
  const BW = opts.weights || BIO_W;
  // El tamaño crece con la gente: unos dos o tres jugadores por casilla al empezar.
  const [w, h] = n <= 6 ? [3, 3] : n <= 10 ? [4, 3] : n <= 16 ? [4, 4] : n <= 24 ? [5, 4] : n <= 36 ? [6, 5] : n <= 52 ? [7, 5] : n <= 72 ? [8, 6] : [9, 7];
  const ids = Object.keys(BW).filter((k) => BW[k] > 0), tot = ids.reduce((s, k) => s + BW[k], 0);
  const roll = () => { let r = Math.random() * tot; for (const k of ids) { r -= BW[k]; if (r <= 0) return k; } return ids[0]; };
  const seeds = Array.from({ length: Math.max(4, Math.round((w * h) / 2.7)) }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, b: i === 0 ? opts.first || "lake" : roll() }));
  const cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = seeds.map((s) => [s, Math.hypot(s.x - x - 0.5, s.y - y - 0.5) + Math.random() * 0.5]).sort((a, b) => a[1] - b[1])[0][0];
    cells.push({ x, y, bio: s.b });
  }
  const adj = cells.map((z) => cells.map((o, i) => [o, i]).filter(([o]) => Math.abs(o.x - z.x) + Math.abs(o.y - z.y) === 1).map(([, i]) => i));
  // Poca agua: como mucho unas pocas casillas de lago y de pantano. Las sobrantes pasan a ser tierra.
  const cap = { lake: Math.max(1, Math.round(cells.length * 0.12)), swamp: Math.max(1, Math.round(cells.length * 0.08)) };
  for (const b of ["lake", "swamp"]) {
    let list = cells.map((c, i) => i).filter((i) => cells[i].bio === b);
    while (list.length > cap[b]) {
      // Se quita primero la casilla más "suelta" (con menos vecinas del mismo tipo).
      list.sort((p, q) => adj[p].filter((i) => cells[i].bio === b).length - adj[q].filter((i) => cells[i].bio === b).length);
      const i = list.shift(), land = adj[i].map((j) => cells[j].bio).filter((x) => x !== "lake" && x !== "swamp");
      cells[i].bio = land.length ? land[Math.floor(Math.random() * land.length)] : "meadow";
    }
  }
  const used = {};
  const zones = cells.map((c) => {
    const list = NAMES[c.bio], k = (used[c.bio] = (used[c.bio] || 0) + 1) - 1;
    const [es, en] = list[k % list.length], suf = k >= list.length ? ` ${Math.floor(k / list.length) + 1}` : "";
    return { ...c, name: L(es + suf, en + suf) };
  });
  // Comunidades de supervivientes (solo si el universo las pide): en zonas de tierra, separadas.
  if (opts.communities) {
    const cand = zones.map((z, i) => i).filter((i) => !["lake", "swamp"].includes(zones[i].bio));
    for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
    const picked = [];
    for (const i of cand) { if (picked.length >= opts.communities) break; if (picked.every((j) => Math.abs(zones[i].x - zones[j].x) + Math.abs(zones[i].y - zones[j].y) > 2)) picked.push(i); }
    picked.forEach((i, k) => { const [es, en] = opts.commNames[k % opts.commNames.length]; zones[i].comm = true; zones[i].name = L(es, en); });
  }
  return { w, h, zones, adj };
}

const WATER = ["lake", "swamp"], GREEN = ["forest", "meadow"], ROCK = ["mountain", "caves"];
// Los eventos de día y noche de la Arena sirven, con su bioma cuando el texto lo pide.
const reused = arena.T.filter((t) => /[dn]/.test(t.ph) && !/Cornucopia|riada|flood/.test(t.es + t.en)).map((t) => {
  const tx = t.es;
  const bio = /río|arroyo|riada/.test(tx) ? WATER : /árbol|arbustos|conejo|raíces|claro/.test(tx) ? GREEN : /cueva|barranco|pozo/.test(tx) ? ROCK : null;
  return { ...t, ph: t.ph.replace(/[^dn]/g, ""), bio: t.bio || bio };
});

const OWN = [
  // ---- el aterrizaje ----
  T("l",1,"{A} aterriza en {Z} y busca refugio.","{A} lands in {Z} and looks for cover."),
  T("l",1,"{A} cae en {Z} justo al lado de un cuchillo.","{A} lands in {Z} right next to a knife.",{get:"knife"}),
  T("l",1,"{A} aterriza en {Z} y encuentra una mochila.","{A} lands in {Z} and finds a backpack.",{get:"pack"}),
  T("l",1,"{A} aterriza en {Z} con una lanza en la mano.","{A} lands in {Z} with a spear in hand.",{get:"spear"}),
  T("l",1,"{A} cae en {Z} junto a un cofre con un hacha y una antorcha.","{A} lands in {Z} next to a chest with an axe and a torch.",{get:["axe","torch"]}),
  T("l",1,"{A} aterriza en {Z} y lo primero que ve es un escudo.","{A} lands in {Z} and spots a shield right away.",{get:"shield"}),
  T("l",2,"{A} y {B} aterrizan a la vez en {Z} y se miran con desconfianza.","{A} and {B} land in {Z} at the same time and eye each other warily."),
  T("l",2,"{A} y {B} se reparten lo que encuentran al aterrizar en {Z}.","{A} and {B} split what they find after landing in {Z}.",{side:true,get:"pack"}),
  T("l",2,"{A} cae encima de {B} al aterrizar y empiezan a pelear: solo se levanta {A}.","{A} lands right on top of {B} and they start fighting: only {A} gets up.",{k:[1],by:[0]}),
  T("l",1,"El paracaídas de {A} no se abre.","{A}'s parachute doesn't open.",{k:[0]}),
  // ---- agua ----
  T("dn",1,"{A} pesca en {Z} y come caliente por primera vez.","{A} fishes in {Z} and eats a hot meal for the first time.",{bio:WATER,eat:[0],w:1.5}),
  T("d",1,"{A} llena su cantimplora en {Z}.","{A} fills {A:their} canteen in {Z}.",{bio:WATER,get:"water",drink:[0],w:1.5}),
  T("dn",1,"{A} se hunde en el lodo de {Z} y no vuelve a salir.","{A} sinks into the mud of {Z} and never comes back up.",{bio:["swamp"],k:[0]}),
  T("dn",2,"{A} ahoga a {B} en las aguas de {Z}.","{A} drowns {B} in the waters of {Z}.",{bio:["lake"],k:[1],by:[0]}),
  // ---- verde ----
  T("d",1,"{A} caza un ciervo en {Z}.","{A} hunts a deer in {Z}.",{bio:GREEN,eat:[0],get:"food",w:1.5}),
  T("dn",2,"{A} y {B} se esconden entre los árboles de {Z}.","{A} and {B} hide among the trees of {Z}.",{bio:["forest"],side:true}),
  T("d",2,"{A} tiende una emboscada a {B} entre los árboles de {Z}.","{A} ambushes {B} among the trees of {Z}.",{bio:["forest"],k:[1],by:[0]}),
  T("d",1,"{A} cruza {Z} a campo abierto, sin dejar de mirar atrás.","{A} crosses {Z} out in the open, looking back the whole time.",{bio:["meadow"]}),
  // ---- roca ----
  T("d",1,"{A} vigila el mapa desde lo alto de {Z}.","{A} watches the map from the heights of {Z}.",{bio:["mountain"],xp:[0]}),
  T("dn",1,"{A} resbala en las rocas de {Z} y cae al vacío.","{A} slips on the rocks of {Z} and falls.",{bio:["mountain"],k:[0]}),
  T("d",2,"{A} empuja a {B} por un barranco de {Z}.","{A} pushes {B} off a cliff in {Z}.",{bio:["mountain"],k:[1],by:[0]}),
  T("n",1,"{A} pasa la noche resguardad{A:o} en {Z}.","{A} spends the night sheltered in {Z}.",{bio:["caves"]}),
  T("dn",1,"Algo vive en {Z}: {A} no sale de la cueva.","Something lives in {Z}: {A} never leaves the cave.",{bio:["caves"],k:[0]}),
  // ---- ruinas y desierto ----
  T("d",1,"{A} rebusca entre las ruinas de {Z} y encuentra algo útil.","{A} searches the ruins of {Z} and finds something useful.",{bio:["ruins"],get:"pack",w:1.5}),
  T("d",1,"{A} encuentra un arco entre los escombros de {Z}.","{A} finds a bow in the rubble of {Z}.",{bio:["ruins"],get:"bow"}),
  T("d",1,"{A} encuentra una caja de explosivos en {Z}.","{A} finds a crate of explosives in {Z}.",{bio:["ruins"],get:"explosives"}),
  T("d",1,"{A} saca un hacha y un escudo de un viejo almacén de {Z}.","{A} pulls an axe and a shield out of an old storeroom in {Z}.",{bio:["ruins"],get:["axe","shield"]}),
  T("dn",1,"{A} explora {Z} con su antorcha y encuentra un escondite lleno de provisiones.","{A} explores {Z} by torchlight and finds a stash of supplies.",{bio:["caves"],need:"torch",get:["food","medkit"],w:2}),
  T("dn",1,"Sin luz, {A} se pierde en las galerías de {Z} y tarda horas en salir.","With no light, {A} gets lost in the tunnels of {Z} for hours.",{bio:["caves"],req:(X,a)=>!X.item(a,"torch")}),
  T("n",1,"{A} pasa una noche helada en {Z}, pero su saco de dormir le salva.","{A} spends a freezing night in {Z}, but {A:their} sleeping bag saves {A:them}.",{bio:["mountain","desert"],need:"sleepingbag"}),
  T("n",1,"El frío de {Z} es demasiado para {A}.","The cold of {Z} is too much for {A}.",{bio:["mountain","desert"],k:[0],req:(X,a)=>!X.item(a,"sleepingbag")}),
  T("d",1,"Desde lo alto de {Z}, {A} usa sus prismáticos para ver dónde está todo el mundo.","From the heights of {Z}, {A} uses {A:their} binoculars to see where everyone is.",{bio:["mountain"],need:"binoculars",xp:[0]}),
  T("dn",1,"Un muro de {Z} se derrumba sobre {A}.","A wall in {Z} collapses on {A}.",{bio:["ruins"],k:[0]}),
  T("d",1,"{A} cruza {Z} bajo un sol abrasador.","{A} crosses {Z} under a scorching sun.",{bio:["desert"],fx:(X,a)=>{a.thirst+=1;}}),
  T("d",1,"{A} encuentra un oasis en mitad de {Z}.","{A} finds an oasis in the middle of {Z}.",{bio:["desert"],drink:[0]}),
  // ---- más eventos de cada sitio ----
  // Bosque
  T("d",1,"{A} sigue unas huellas por {Z} hasta un nido lleno de huevos.","{A} follows tracks through {Z} to a nest full of eggs.",{bio:["forest"],eat:[0]}),
  T("d",1,"{A} trepa al árbol más alto de {Z} para orientarse.","{A} climbs the tallest tree in {Z} to get {A:their} bearings.",{bio:["forest"],xp:[0]}),
  T("dn",1,"Una rama enorme se desploma en {Z} y aplasta a {A}.","A huge branch crashes down in {Z} and crushes {A}.",{bio:["forest"],k:[0],w:0.7}),
  T("d",2,"{A} y {B} se cruzan en la espesura de {Z} y fingen no haberse visto.","{A} and {B} cross paths in the thick of {Z} and pretend not to have seen each other.",{bio:["forest"],req:(X,a,b)=>!X.sameSide(a,b)}),
  T("dn",2,"{A} se oculta en el hueco de un árbol de {Z} mientras {B} pasa de largo.","{A} hides in a hollow tree in {Z} while {B} walks right past.",{bio:["forest"],req:(X,a,b)=>!X.sameSide(a,b)}),
  T("dn",2,"{A} tiende un lazo entre los árboles de {Z} y {B} queda colgando.","{A} rigs a snare between the trees of {Z} and {B} is left hanging.",{bio:["forest"],need:"rope",use:true,k:[1],by:[0],w:1.5}),
  T("n",1,"Los aullidos de {Z} no dejan dormir a {A} en toda la noche.","The howling in {Z} keeps {A} awake all night.",{bio:["forest"]}),
  // Pradera
  T("d",1,"{A} recoge fresas silvestres en {Z}.","{A} picks wild strawberries in {Z}.",{bio:["meadow"],eat:[0]}),
  T("d",1,"En {Z} no hay dónde esconderse: {A} cruza a toda prisa.","There's nowhere to hide in {Z}: {A} crosses at a run.",{bio:["meadow"]}),
  T("d",2,"{A} ve a {B} a lo lejos en {Z} y le acierta con una flecha.","{A} spots {B} far off in {Z} and hits {B:them} with an arrow.",{bio:["meadow"],need:"bow",k:[1],by:[0],w:2}),
  T("d",1,"{A} se tumba entre la hierba alta de {Z} y espera a que caiga la noche.","{A} lies down in the tall grass of {Z} and waits for nightfall.",{bio:["meadow"]}),
  T("dn",1,"Cae una tormenta eléctrica sobre {Z} y un rayo alcanza a {A}.","A thunderstorm breaks over {Z} and lightning strikes {A}.",{bio:["meadow","mountain"],k:[0],w:0.5}),
  T("d",2,"{A} y {B} se enfrentan a campo abierto en {Z}. Solo queda en pie {A}.","{A} and {B} face off in the open in {Z}. Only {A} is left standing.",{bio:["meadow"],k:[1],by:[0],w:1.5}),
  // Lago
  T("d",1,"{A} se lava las heridas en el agua limpia de {Z}.","{A} washes {A:their} wounds in the clean water of {Z}.",{bio:["lake"],needWound:true,heal:[0],w:2}),
  T("d",1,"{A} construye una balsa y llega a una isla de {Z}.","{A} builds a raft and reaches an island in {Z}.",{bio:["lake"],xp:[0]}),
  T("d",1,"{A} pesca con su lanza en las aguas de {Z}.","{A} spearfishes in the waters of {Z}.",{bio:["lake"],need:"spear",eat:[0],get:"food"}),
  T("dn",1,"Algo se mueve bajo el agua de {Z} y arrastra a {A} al fondo.","Something moves under the water of {Z} and drags {A} down.",{bio:["lake"],k:[0],w:0.6}),
  T("n",2,"{A} y {B} se turnan para vigilar la orilla de {Z}.","{A} and {B} take turns watching the shore of {Z}.",{bio:["lake"],ally:true}),
  T("d",1,"{A} encuentra una cantimplora flotando en {Z}.","{A} finds a canteen floating in {Z}.",{bio:["lake"],get:"water"}),
  // Pantano
  T("dn",1,"Una picadura de {Z} se le infecta a {A}.","A bite from {Z} gets infected on {A}.",{bio:["swamp"],wound:[0]}),
  T("d",1,"{A} se cubre de barro en {Z} para camuflarse.","{A} covers {A:themselves} in mud in {Z} as camouflage.",{bio:["swamp"],xp:[0]}),
  T("dn",1,"Una sanguijuela gigante de {Z} deja a {A} sin fuerzas.","A giant leech in {Z} drains {A}'s strength.",{bio:["swamp"],wound:[0]}),
  T("dn",2,"{A} se esconde bajo el agua de {Z} respirando por una caña mientras {B} le busca.","{A} hides under the water of {Z}, breathing through a reed, while {B} hunts for {A:them}.",{bio:["swamp"],req:(X,a,b)=>!X.sameSide(a,b),xp:[0]}),
  T("dn",1,"Los gases de {Z} marean a {A}, que cae y ya no se levanta.","The fumes of {Z} make {A} dizzy; {A} falls and never gets up.",{bio:["swamp"],k:[0],w:0.6}),
  T("d",2,"{A} atrae a {B} hasta las arenas movedizas de {Z}.","{A} lures {B} into the quicksand of {Z}.",{bio:["swamp"],k:[1],by:[0],w:1.5}),
  // Montaña
  T("n",1,"{A} encuentra un saliente seco en {Z} donde pasar la noche.","{A} finds a dry ledge in {Z} to spend the night.",{bio:["mountain"]}),
  T("dn",1,"Un alud de piedras baja por {Z} y se lleva por delante a {A}.","A rockslide comes down {Z} and sweeps {A} away.",{bio:["mountain"],k:[0],w:0.7}),
  T("d",2,"{A} lanza rocas desde lo alto de {Z} sobre {B}.","{A} hurls rocks from the top of {Z} down on {B}.",{bio:["mountain"],k:[1],by:[0],w:1.5}),
  T("d",2,"{A} ayuda a {B} a superar un paso difícil de {Z}.","{A} helps {B} over a tricky pass in {Z}.",{bio:["mountain"],fx:(X,a,b)=>X.both(a,b,15)}),
  T("n",2,"Desde {Z}, {A} ve el humo de una hoguera y ya sabe dónde está {B}.","From {Z}, {A} sees the smoke of a campfire and knows where {B} is.",{bio:["mountain"],req:(X,a,b)=>!X.sameSide(a,b)}),
  T("n",1,"El viento helado de {Z} le corta la piel a {A}.","The icy wind of {Z} cuts into {A}'s skin.",{bio:["mountain"],wound:[0],req:(X,a)=>!X.item(a,"sleepingbag")}),
  // Ruinas
  T("n",1,"{A} encuentra un diario viejo entre las ruinas de {Z} y lo lee a la luz de la luna.","{A} finds an old diary in the ruins of {Z} and reads it by moonlight.",{bio:["ruins"]}),
  T("dn",2,"{A} prepara una trampa en un pasillo derrumbado de {Z}, y {B} cae en ella.","{A} rigs a trap in a collapsed corridor of {Z}, and {B} walks into it.",{bio:["ruins"],k:[1],by:[0]}),
  T("d",1,"{A} sube a lo alto de una torre de {Z} para vigilar.","{A} climbs a tower in {Z} to keep watch.",{bio:["ruins"],xp:[0]}),
  T("dn",2,"{A} y {B} se atrincheran en un edificio de {Z}.","{A} and {B} barricade themselves in a building in {Z}.",{bio:["ruins"],side:true}),
  T("d",1,"El suelo podrido de {Z} cede bajo los pies de {A}.","The rotten floor in {Z} gives way under {A}.",{bio:["ruins"],wound:[0]}),
  T("d",1,"{A} encuentra un botiquín en una vieja enfermería de {Z}.","{A} finds a med kit in an old infirmary in {Z}.",{bio:["ruins"],get:"medkit"}),
  T("d",1,"{A} se hace con un escudo en una armería olvidada de {Z}.","{A} takes a shield from a forgotten armoury in {Z}.",{bio:["ruins"],get:"shield"}),
  // Desierto
  T("d",1,"{A} cava en la arena de {Z} y encuentra agua turbia.","{A} digs in the sand of {Z} and finds muddy water.",{bio:["desert"],drink:[0]}),
  T("d",1,"Una tormenta de arena en {Z} deja a {A} sin rumbo.","A sandstorm in {Z} leaves {A} lost.",{bio:["desert"],fx:(X,a)=>{a.thirst+=1;}}),
  T("d",1,"{A} sufre una insolación cruzando {Z}.","{A} gets sunstroke crossing {Z}.",{bio:["desert"],wound:[0]}),
  T("dn",1,"Un escorpión de {Z} pica a {A}.","A scorpion in {Z} stings {A}.",{bio:["desert"],wound:[0]}),
  T("dn",1,"El veneno de un escorpión de {Z} acaba con {A}.","A scorpion's venom in {Z} finishes {A}.",{bio:["desert"],k:[0],w:0.6}),
  T("d",2,"{A} deja a {B} enterrad{B:o} bajo la arena de {Z}.","{A} leaves {B} buried under the sand of {Z}.",{bio:["desert"],k:[1],by:[0]}),
  T("d",1,"{A} persigue un espejismo por {Z} durante horas.","{A} chases a mirage across {Z} for hours.",{bio:["desert"],fx:(X,a)=>{a.thirst+=1;}}),
  // Cuevas
  T("dn",1,"{A} descubre pinturas antiguas en las paredes de {Z}.","{A} discovers ancient paintings on the walls of {Z}.",{bio:["caves"]}),
  T("dn",2,"{A} y {B} se refugian juntos en {Z} mientras fuera ruge la tormenta.","{A} and {B} shelter together in {Z} while the storm roars outside.",{bio:["caves"],side:true,fx:(X,a,b)=>X.both(a,b,10)}),
  T("dn",1,"Una colonia de murciélagos de {Z} ataca a {A}.","A colony of bats in {Z} attacks {A}.",{bio:["caves"],wound:[0],req:(X,a)=>!X.item(a,"torch")}),
  T("dn",2,"{A} espera a {B} en la oscuridad de {Z} y no falla.","{A} waits for {B} in the darkness of {Z} and doesn't miss.",{bio:["caves"],k:[1],by:[0],w:1.5}),
  T("d",1,"{A} encuentra un manantial subterráneo en {Z}.","{A} finds an underground spring in {Z}.",{bio:["caves"],drink:[0]}),
  T("dn",1,"El techo de {Z} se derrumba sobre {A}.","The roof of {Z} caves in on {A}.",{bio:["caves"],k:[0],w:0.6}),
  // ---- bases ----
  T("dn",2,"{A} y {B} levantan una base en {Z}.","{A} and {B} set up a base in {Z}.",
    {kind:"base",w:1.6,req:(X,a,b)=>X.map&&X.sameSide(a,b)&&!X.hasBase(a),fx:(X,a,b)=>X.buildBase([a,b])}),
  T("d",1,"{A} convierte un refugio de {Z} en su base.","{A} turns a shelter in {Z} into {A:their} base.",
    {kind:"base",req:(X,a)=>X.map&&!X.hasBase(a),fx:(X,a)=>X.buildBase([a])}),
  T("dn",1,"{A} refuerza su base de {Z} con troncos y piedras.","{A} reinforces {A:their} base in {Z} with logs and stones.",{xp:[0],req:(X,a)=>X.hasBase(a)}),
  T("dn",2,"{A} asalta la base de {B} en {Z} y la reduce a cenizas.","{A} raids {B}'s base in {Z} and burns it to the ground.",
    {kind:"raid",w:3,wound:[1],req:(X,a,b)=>X.enemyBase(a,b),fx:(X,a,b)=>X.razeBase(a,b)}),
  T("n",2,"{A} intenta asaltar la base de {B}, pero sus defensas le rechazan.","{A} tries to raid {B}'s base, but the defences drive {A:them} off.",
    {kind:"raid",wound:[0],req:(X,a,b)=>X.enemyBase(a,b)}),
  T("dn",3,"{A} y {B} defienden su base de {Z} y acaban con {C}.","{A} and {B} defend their base in {Z} and take down {C}.",
    {w:2.5,k:[2],by:[0,1],req:(X,a,b,c)=>c&&X.hasBase(a)&&X.sameSide(a,b)&&!X.sameSide(a,c)}),
  T("d",2,"{A} y {B} se reparten las provisiones de su base.","{A} and {B} share out the supplies in their base.",
    {req:(X,a,b)=>X.hasBase(a)&&X.sameSide(a,b),eat:[0,1],drink:[0,1]}),
  T("dn",1,"{A} encuentra una base enemiga sin vigilancia en {Z} y la destruye.","{A} finds an unguarded enemy base in {Z} and destroys it.",
    {kind:"raid",w:3,req:(X,a)=>X.rivalBase(a),fx:(X,a)=>X.razeRival(a)}),
  T("dn",2,"{A} vuela la base de {B} en {Z} con explosivos.","{A} blows up {B}'s base in {Z} with explosives.",
    {kind:"raid",w:4,need:"explosives",use:true,wound:[1],req:(X,a,b)=>X.enemyBase(a,b),fx:(X,a,b)=>X.razeBase(a,b)}),
  T("dn",1,"{A} levanta una base en {Z} en un momento gracias a su hacha.","{A} sets up a base in {Z} in no time thanks to {A:their} axe.",
    {kind:"base",need:"axe",req:(X,a)=>X.map&&!X.hasBase(a),fx:(X,a)=>X.buildBase([a])}),
  T("d",1,"{A} saquea una base abandonada en {Z}.","{A} loots an abandoned base in {Z}.",
    {get:"pack",w:2,req:(X,a)=>X.orphanBase(a),fx:(X,a)=>X.razeOrphan(a)}),
  // ---- poco probables y más muertes en el mapa ----
  T("d",1,"{A} encuentra en {Z} una cabaña abandonada con la nevera llena.","{A} finds an abandoned cabin in {Z} with a full fridge.",{bio:["forest","meadow"],w:0.3,get:["food","water"],eat:[0],drink:[0]}),
  T("d",1,"{A} pesca un pez enorme en {Z}. Hoy se cena bien.","{A} catches a huge fish in {Z}. Dinner is good tonight.",{bio:["lake"],w:0.6,eat:[0]}),
  T("d",1,"Algo enorme se mueve bajo el agua de {Z} y arrastra a {A}.","Something huge moves under the water of {Z} and drags {A} down.",{bio:["lake","swamp"],k:[0],w:0.5}),
  T("d",1,"{A} encuentra un espejismo en {Z}… que resulta ser un oasis de verdad.","{A} spots a mirage in {Z}… which turns out to be a real oasis.",{bio:["desert"],w:0.3,drink:[0]}),
  T("d",1,"{A} persigue un espejismo por {Z} hasta caer rendid{A:o}.","{A} chases a mirage across {Z} until collapsing.",{bio:["desert"],k:[0],w:0.6}),
  T("d",2,"{A} provoca un alud en {Z} justo encima de {B}.","{A} triggers an avalanche in {Z} right on top of {B}.",{bio:["mountain"],k:[1],by:[0]}),
  T("d",2,"{A} y {B} pelean al borde de un precipicio en {Z}. Cae {B}.","{A} and {B} fight on a cliff edge in {Z}. {B} falls.",{bio:["mountain"],k:[1],by:[0]}),
  T("dn",2,"{A} encierra a {B} en una galería de {Z} y tapa la salida.","{A} traps {B} in a tunnel of {Z} and seals the exit.",{bio:["caves"],k:[1],by:[0]}),
  T("d",2,"{A} usa los muros de {Z} como cobertura y abate a {B}.","{A} uses the walls of {Z} as cover and shoots {B}.",{bio:["ruins"],k:[1],by:[0],need:"bow"}),
  T("d",1,"En {Z}, {A} encuentra un diario de otra partida. Aprende mucho.","In {Z}, {A} finds a diary from another game. {A:they} learns a lot.",{bio:["ruins"],w:0.3,xp:[0],fx:(X,a)=>X.lv(a,1)}),
  T("n",2,"Las luciérnagas de {Z} delatan a {B}, y {A} no falla.","The fireflies of {Z} give {B} away, and {A} doesn't miss.",{bio:["meadow","swamp"],k:[1],by:[0]}),
  T("d",1,"Un enjambre de avispas de {Z} persigue a {A} hasta el agotamiento.","A swarm of wasps in {Z} chases {A} to exhaustion.",{bio:["forest","meadow"],k:[0],w:0.6}),
  // ---- vida en la base ----
  T("dn",1,"{A} pasa el día en su base de {Z}: ordena, cocina y recupera fuerzas.","{A} spends the day at {A:their} base in {Z}: tidying, cooking and recovering.",{req:(X,a)=>X.hasBase(a),eat:[0],drink:[0],w:2.5}),
  T("dn",2,"{A} y {B} cavan un pozo junto a su base de {Z}.","{A} and {B} dig a well next to their base in {Z}.",{req:(X,a,b)=>X.hasBase(a)&&X.sameSide(a,b),get:["water","water"],xp:[0,1],fx:(X,a,b)=>X.give(b,"water")}),
  T("dn",1,"{A} monta un huerto en la base de {Z}.","{A} plants a vegetable patch at the base in {Z}.",{req:(X,a)=>X.hasBase(a),get:["food","food"],xp:[0]}),
  T("n",2,"{A} y {B} cenan junto al fuego de su base y hablan de qué harán si salen de aquí.","{A} and {B} eat by their base fire and talk about what they'll do if they get out.",{req:(X,a,b)=>X.hasBase(a)&&X.sameSide(a,b),eat:[0,1],fx:(X,a,b)=>X.both(a,b,12)}),
  T("dn",1,"{A} pone trampas alrededor de su base de {Z}.","{A} sets traps around {A:their} base in {Z}.",{req:(X,a)=>X.hasBase(a),xp:[0]}),
  T("dn",2,"Las trampas de la base de {A} atrapan a {B}.","The traps around {A}'s base catch {B}.",{k:[1],by:[0],req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b),w:1.2}),
  T("dn",2,"{B} intenta colarse en la base de {A}, pero {A} le oye llegar y le echa.","{B} tries to sneak into {A}'s base, but {A} hears {B:them} coming and drives {B:them} off.",{req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b),wound:[1]}),
  T("dn",2,"{A} invita a {B} a refugiarse en su base de {Z}. Desde hoy son aliados.","{A} invites {B} to shelter at {A:their} base in {Z}. From today they're allies.",{al:"form",req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b)&&X.avg(a,b)>=20&&!X.teams}),
  T("n",1,"Desde la base de {Z}, {A} vigila el horizonte toda la noche.","From the base in {Z}, {A} watches the horizon all night.",{req:(X,a)=>X.hasBase(a)}),
  T("dn",1,"{A} no quiere salir de su base de {Z}. Ahí fuera es peor.","{A} won't leave {A:their} base in {Z}. It's worse out there.",{req:(X,a)=>X.hasBase(a),w:1.5}),
  T("dn",2,"{A} y {B} se pelean por quién hace guardia en la base. Al final, ninguno.","{A} and {B} argue over who keeps watch at the base. In the end, nobody does.",{req:(X,a,b)=>X.hasBase(a)&&X.sameSide(a,b),fx:(X,a,b)=>X.both(a,b,-8)}),
  T("dn",3,"{A} y {B} asedian la base de {C} en {Z} hasta que se rinde de hambre.","{A} and {B} besiege {C}'s base in {Z} until {C:they} gives in to hunger.",{k:[2],by:[0,1],side:[[0,1]],req:(X,a,b,c)=>c&&X.enemyBase(a,c)&&!X.sameSide(a,c),fx:(X,a,b,c)=>X.razeBase(a,c),kind:"raid"}),
  // ---- terreno ----
  T("d",1,"{A} encuentra panales en {Z}. Algunas picaduras, mucha miel.","{A} finds honeycombs in {Z}. A few stings, lots of honey.",{bio:["forest","meadow"],get:["food","food"],eat:[0]}),
  T("d",1,"{A} derrite nieve en {Z} y llena las botellas.","{A} melts snow in {Z} and fills the bottles.",{bio:["mountain"],get:["water","water"],drink:[0]}),
  T("d",1,"Las goteras de {Z} le dan a {A} toda el agua que necesita.","The drips in {Z} give {A} all the water {A:they} needs.",{bio:["caves"],get:"water",drink:[0]}),
  T("d",1,"{A} encuentra latas de conserva en un sótano de {Z}.","{A} finds canned food in a cellar in {Z}.",{bio:["ruins"],get:["food","food"]}),
  T("d",1,"{A} exprime unos cactus en {Z}. No sabe bien, pero es agua.","{A} squeezes some cacti in {Z}. It tastes awful, but it's water.",{bio:["desert"],get:"water",drink:[0]}),
  T("d",1,"{A} caza ranas en {Z}.","{A} catches frogs in {Z}.",{bio:["swamp","lake"],get:"food",eat:[0]}),
  T("d",2,"{A} y {B} cruzan {Z} atados con una cuerda para no perderse.","{A} and {B} cross {Z} roped together so they don't get lost.",{bio:["desert","mountain","swamp"],need:"rope",side:[[0,1]],fx:(X,a,b)=>X.both(a,b,10)}),
  T("d",1,"Una tormenta de arena en {Z} deja a {A} sin rumbo.","A sandstorm in {Z} leaves {A} lost.",{bio:["desert"]}),
  T("d",1,"Una tormenta de arena en {Z} sepulta a {A}.","A sandstorm in {Z} buries {A}.",{bio:["desert"],k:[0],w:0.6}),
  T("d",1,"Un desprendimiento en {Z} atrapa a {A} bajo las rocas.","A rockslide in {Z} traps {A} under the rocks.",{bio:["mountain","caves"],k:[0],w:0.7}),
  T("n",1,"Las sanguijuelas de {Z} se ceban con {A} mientras duerme.","The leeches of {Z} feast on {A} while {A:they} sleeps.",{bio:["swamp"],wound:[0]}),
  T("d",2,"{A} y {B} encuentran un bote en {Z} y navegan un rato en calma.","{A} and {B} find a boat in {Z} and drift for a while in peace.",{bio:["lake"],fx:(X,a,b)=>X.both(a,b,12)}),
  T("d",2,"{A} hunde el bote de {B} en mitad de {Z}.","{A} sinks {B}'s boat in the middle of {Z}.",{bio:["lake"],k:[1],by:[0]}),
  T("d",1,"{A} sube a lo más alto de {Z} y ve por dónde se cerrará la tormenta.","{A} climbs to the top of {Z} and sees where the storm will close.",{bio:["mountain","ruins"],xp:[0]}),
  // ---- cómicos y muertes estúpidas en el mapa ----
  T("d",1,"{A} se pasa la mañana intentando pescar en {Z} con las manos. Pesca una bota.","{A} spends the morning trying to fish in {Z} by hand. Catches a boot.",{bio:["lake","swamp"],kind:"comic"}),
  T("d",1,"{A} grita en {Z} para oír el eco. El eco le delata.","{A} shouts in {Z} to hear the echo. The echo gives {A:them} away.",{bio:["caves","mountain"],kind:"comic"}),
  T("d",1,"{A} intenta surfear una duna de {Z} con una tapa de cubo.","{A} tries to surf a dune in {Z} on a bin lid.",{bio:["desert"],kind:"comic"}),
  T("d",1,"{A} lame un carámbano en {Z} y se queda pegad{A:o}. Media hora.","{A} licks an icicle in {Z} and gets stuck. For half an hour.",{bio:["mountain"],kind:"comic"}),
  T("d",1,"{A} se mete en {Z} sin mirar el mapa y sale de la tormenta por error.","{A} wanders into {Z} without checking the map and steps out of the storm by accident.",{kind:"stupid",k:[0],w:0.4}),
  T("d",1,"{A} se asoma demasiado a la sima de {Z} \"para ver el fondo\". Lo ve.","{A} leans too far over the chasm in {Z} \"to see the bottom\". {A:they} sees it.",{bio:["caves","mountain"],kind:"stupid",k:[0],w:0.5}),
  T("d",1,"{A} intenta cruzar {Z} saltando de nenúfar en nenúfar.","{A} tries to cross {Z} hopping from lily pad to lily pad.",{bio:["lake","swamp"],kind:"stupid",k:[0],w:0.5}),
  T("d",1,"{A} toca el botón rojo de un búnker de {Z}.","{A} presses the red button in a bunker in {Z}.",{bio:["ruins"],kind:"stupid",k:[0],w:0.5}),
  // ---- encuentros: quien coincide en una zona casi siempre acaba interactuando ----
  T("dn",2,"{A} y {B} coinciden en {Z}. Tras un momento de tensión, comparten la hoguera.","{A} and {B} run into each other in {Z}. After a tense moment, they share the fire.",{w:2,req:(X,a,b)=>!X.sameSide(a,b)&&X.avg(a,b)>-30,fx:(X,a,b)=>X.both(a,b,12)}),
  T("dn",2,"{A} sorprende a {B} en {Z}, pero le deja ir con una advertencia.","{A} catches {B} off guard in {Z}, but lets {B:them} go with a warning.",{w:1.5,req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>{X.add(b,a,15);X.add(a,b,-5)}}),
  T("dn",2,"{A} y {B} se reparten {Z} sin pelear: cada uno en una orilla.","{A} and {B} split {Z} between them without fighting: each on one side.",{w:1.2,req:(X,a,b)=>!X.sameSide(a,b)}),
  T("dn",2,"{A} y {B} intercambian noticias en {Z}: dónde hay agua, quién anda cerca.","{A} and {B} trade news in {Z}: where there's water, who's around.",{w:1.5,req:(X,a,b)=>X.avg(a,b)>-20,fx:(X,a,b)=>X.both(a,b,8),xp:[0,1]}),
  T("dn",2,"{A} y {B} se pelean por un rincón de {Z}. Acaba con un ojo morado.","{A} and {B} fight over a corner of {Z}. It ends with a black eye.",{w:1.5,wound:[1],hurt:true,req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-25)}),
  T("dn",2,"{A} le salva el pellejo a {B} en {Z} sin pedir nada a cambio.","{A} saves {B}'s skin in {Z} without asking for anything in return.",{w:1,fx:(X,a,b)=>{X.add(b,a,40);X.mem(b,"saved",{b:a})}}),
  T("dn",2,"{A} y {B} se unen en {Z}: juntos tienen más posibilidades.","{A} and {B} team up in {Z}: together they stand a better chance.",{w:1.6,al:"form",req:(X,a,b)=>!X.teams&&!X.sameSide(a,b)&&X.avg(a,b)>=10}),
  T("dn",2,"{A} se cuela en el campamento de {B} en {Z} y le roba la comida.","{A} sneaks into {B}'s camp in {Z} and steals the food.",{w:1.2,req:(X,a,b)=>!X.sameSide(a,b)&&X.item(b,"food"),fx:(X,a,b)=>{X.take(b,a,"food");X.add(b,a,-30)}}),
  T("dn",3,"{A}, {B} y {C} se refugian juntos de la lluvia en {Z} y acaban riéndose.","{A}, {B} and {C} shelter from the rain together in {Z} and end up laughing.",{w:1.2,fx:(X,a,b,c)=>{X.both(a,b,8);X.both(b,c,8);X.both(a,c,8)}}),
  T("dn",3,"{A} hace de mediador entre {B} y {C} en {Z}. Funciona, por ahora.","{A} mediates between {B} and {C} in {Z}. It works, for now.",{w:1,req:(X,a,b,c)=>c&&X.avg(b,c)<0,fx:(X,a,b,c)=>{X.both(b,c,20);X.add(b,a,10);X.add(c,a,10)}}),
  T("dn",2,"{A} reta a {B} a una carrera por {Z}. Gana {A} y se queda con el premio.","{A} challenges {B} to a race across {Z}. {A} wins and takes the prize.",{w:0.8,req:(X,a,b)=>X.avg(a,b)>-10&&b.inv.length>0,fx:(X,a,b)=>{const it=b.inv[0];X.take(b,a,it)}}),
  T("n",2,"{A} y {B} se quedan despiertos en {Z} contándose su vida.","{A} and {B} stay up in {Z} telling each other their life stories.",{w:1.4,req:(X,a,b)=>X.avg(a,b)>0,fx:(X,a,b)=>X.both(a,b,15)}),
  T("dn",2,"{A} enseña a {B} los secretos de {Z}.","{A} shows {B} the secrets of {Z}.",{xp:[1],req:(X,a,b)=>X.avg(a,b)>10,fx:(X,a,b)=>X.add(b,a,10)}),
  T("dn",2,"{A} encuentra a {B} herid{B:o} en {Z} y le cura.","{A} finds {B} hurt in {Z} and patches {B:them} up.",{needWound:false,heal:[1],req:(X,a,b)=>X.wounded(b)&&X.avg(a,b)>-20,fx:(X,a,b)=>X.add(b,a,30)}),
  T("dn",2,"{A} y {B} se juegan quién se queda en {Z} a cara o cruz. Pierde {B} y se va.","{A} and {B} flip a coin for who stays in {Z}. {B} loses and leaves.",{w:0.8,kind:"comic"}),
  T("dn",2,"{A} y {B} se encuentran en {Z} y descubren que les une el odio a la misma persona.","{A} and {B} meet in {Z} and find they hate the same person.",{w:0.8,fx:(X,a,b)=>X.both(a,b,18)}),
  T("dn",2,"{A} encuentra la base de {B} vacía en {Z} y deja una nota: \"Te estoy vigilando\".","{A} finds {B}'s base empty in {Z} and leaves a note: \"I'm watching you\".",{w:0.8,kind:"comic",req:(X,a,b)=>X.rivalBase(a)&&!X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-15)}),
  // ---- tanda nueva del mapa ----
  T("d",1,"{A} sube a lo más alto de un árbol de {Z} y dibuja un mapa de la zona.","{A} climbs the tallest tree in {Z} and sketches a map of the area.",{bio:["forest"],xp:[0]}),
  T("d",2,"{A} y {B} se pierden en la niebla de {Z} y acaban en el mismo claro.","{A} and {B} get lost in the fog of {Z} and end up in the same clearing.",{bio:["forest","swamp"],fx:(X,a,b)=>X.both(a,b,8)}),
  T("d",1,"{A} encuentra un manantial caliente en {Z} y se recupera.","{A} finds a hot spring in {Z} and recovers.",{bio:["mountain","caves"],heal:[0],drink:[0]}),
  T("d",1,"{A} pasa el día pescando en {Z}. Vuelve con la mochila llena.","{A} spends the day fishing in {Z}. Comes back with a full bag.",{bio:["lake"],get:["food","food"]}),
  T("d",2,"{A} empuja a {B} al agua helada de {Z}.","{A} pushes {B} into the icy water of {Z}.",{bio:["lake","mountain"],k:[1],by:[0],w:0.7}),
  T("d",1,"{A} cruza {Z} de noche guiándose por las estrellas.","{A} crosses {Z} at night by the stars.",{bio:["desert","meadow"],xp:[0]}),
  T("d",1,"Un escorpión de {Z} pica a {A}.","A scorpion in {Z} stings {A}.",{bio:["desert"],wound:[0]}),
  T("d",2,"{A} y {B} se resguardan del sol en una cueva de {Z} y hablan durante horas.","{A} and {B} shelter from the sun in a cave in {Z} and talk for hours.",{bio:["desert","caves"],fx:(X,a,b)=>X.both(a,b,14)}),
  T("d",1,"{A} encuentra pinturas antiguas en las paredes de {Z}.","{A} finds ancient paintings on the walls of {Z}.",{bio:["caves","ruins"],xp:[0]}),
  T("d",1,"En {Z}, {A} construye una balsa con troncos y cuerda.","In {Z}, {A} builds a raft from logs and rope.",{bio:["lake","swamp"],need:"rope",xp:[0]}),
  T("d",2,"{A} tiende una red entre los árboles de {Z} y atrapa a {B}.","{A} strings a net between the trees of {Z} and catches {B}.",{bio:["forest"],wound:[1],req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-30)}),
  T("d",1,"Un rebaño en estampida cruza {Z}. {A} se sube a una roca a tiempo.","A stampeding herd crosses {Z}. {A} climbs a rock just in time.",{bio:["meadow"]}),
  T("d",1,"Un rebaño en estampida cruza {Z} y arrolla a {A}.","A stampeding herd crosses {Z} and tramples {A}.",{bio:["meadow"],k:[0],w:0.6}),
  T("n",2,"{A} y {B} ven una lluvia de estrellas desde {Z}. Piden el mismo deseo.","{A} and {B} watch a meteor shower from {Z}. They make the same wish.",{bio:["meadow","mountain","desert"],fx:(X,a,b)=>X.both(a,b,15)}),
  T("dn",1,"{A} se hace fuerte en {Z} y espera a que vengan a por {A:them}.","{A} digs in at {Z} and waits for them to come.",{req:(X,a)=>X.hasBase(a),xp:[0]}),
  // ---- más variedad en el mapa ----
  T("d",1,"{A} recorre {Z} de punta a punta para conocer el terreno.","{A} walks {Z} end to end to learn the terrain.",{xp:[0]}),
  T("d",1,"{A} encuentra huellas frescas en {Z} y decide no seguirlas.","{A} finds fresh tracks in {Z} and decides not to follow them.",{}),
  T("d",1,"{A} marca el camino por {Z} con piedras para no perderse.","{A} marks the path through {Z} with stones so as not to get lost.",{}),
  T("d",1,"{A} encuentra en {Z} un refugio abandonado con algo útil dentro.","{A} finds an abandoned shelter in {Z} with something useful inside.",{get:"pack"}),
  T("d",1,"El sol de {Z} deja a {A} agotad{A:o}.","The sun in {Z} leaves {A} exhausted.",{bio:["desert","meadow"]}),
  T("d",1,"{A} se resbala en las rocas de {Z} y se tuerce un tobillo.","{A} slips on the rocks of {Z} and twists an ankle.",{bio:["mountain","caves"],wound:[0]}),
  T("d",1,"{A} se esconde entre los juncos de {Z} y ve pasar a otros tributos.","{A} hides among the reeds of {Z} and watches other tributes go by.",{bio:["swamp","lake"]}),
  T("d",1,"{A} se queda embobad{A:o} viendo el atardecer desde {Z}.","{A} stares at the sunset from {Z}, mesmerized.",{}),
  T("d",2,"{A} y {B} se disputan el mejor sitio de {Z}. Al final lo comparten.","{A} and {B} argue over the best spot in {Z}. In the end they share it.",{fx:(X,a,b)=>X.both(a,b,6)}),
  T("d",2,"{A} sorprende a {B} en {Z} y le roba sin que se dé cuenta.","{A} surprises {B} in {Z} and robs {B:them} without being noticed.",{req:(X,a,b)=>!X.sameSide(a,b)&&b.inv.length>0,fx:(X,a,b)=>{X.take(b,a,b.inv[0]);X.add(b,a,-20)}}),
  T("n",1,"{A} pasa una noche tranquila en {Z}. Por fin duerme de un tirón.","{A} has a quiet night in {Z}. Finally sleeps straight through.",{}),
  T("n",1,"El viento de {Z} no deja dormir a {A}.","The wind in {Z} keeps {A} awake.",{bio:["mountain","desert","meadow"]})
];

// Eventos globales: no hay fases fijas, pero el mapa puede sorprender en cualquier momento.
const GLOBALS = [
  { id: "meteor", w: 1, needPeople: true, t: L("Una lluvia de meteoritos golpea {Z}.", "A meteor shower hits {Z}."),
    fx: ({ z, here, kill, safe, bases, raze }) => { bases.filter((b) => b.alive && b.z === z && Math.random() < 0.5).forEach(raze); here.forEach((p) => { if (!safe(p) && Math.random() < 0.45) kill(p); }); } },
  { id: "fog", w: 1.2, needPeople: true, t: L("Una niebla tóxica cubre {Z}.", "Toxic fog covers {Z}."),
    fx: ({ here, safe }) => here.forEach((p) => { if (!safe(p)) p.wounds = Math.min(3, p.wounds + 1); }) },
  { id: "cold", w: 0.8, all: true, t: L("Una helada cae sobre el mapa: quien no tiene saco de dormir lo pasa fatal.", "A frost falls on the map: anyone without a sleeping bag suffers."),
    fx: ({ all, safe }) => all.forEach((p) => { if (!p.inv.includes("sleepingbag") && !safe(p) && Math.random() < 0.4) p.wounds = Math.min(3, p.wounds + 1); }) },
  { id: "heat", w: 1, all: true, t: L("Una ola de calor seca todo el mapa.", "A heatwave dries out the whole map."),
    fx: ({ all, safe }) => all.forEach((p) => { p.thirst += safe(p) ? 0.5 : 1.5; }) },
  { id: "rain", w: 1, all: true, t: L("Llueve a cántaros: por fin hay agua para todos.", "It pours down: finally there's water for everyone."),
    fx: ({ all }) => all.forEach((p) => { p.thirst = 0; }) },
  { id: "drop", w: 1.6, t: L("Un paquete de suministros cae del cielo en {Z}.", "A supply drop falls from the sky in {Z}."),
    fx: ({ here, give, pick }) => here.forEach((p) => give(p, pick(["medkit", "food", "water", "bow", "spear", "axe", "shield", "torch", "binoculars", "explosives"]))) },
  { id: "quake", w: 0.8, needPeople: true, t: L("Un terremoto sacude {Z}.", "An earthquake shakes {Z}."),
    fx: ({ z, here, safe, bases, raze }) => { bases.filter((b) => b.alive && b.z === z && Math.random() < 0.4).forEach(raze); here.forEach((p) => { if (!safe(p) && Math.random() < 0.5) p.wounds = Math.min(3, p.wounds + 1); }); } },
  { id: "beasts", w: 1, needPeople: true, t: L("Una manada de bestias arrasa {Z}.", "A pack of beasts tears through {Z}."),
    // Quien lleva antorcha las espanta.
    fx: ({ here, kill, safe }) => { const prey = here.filter((p) => !p.inv.includes("torch") && !safe(p)); const v = prey[Math.floor(Math.random() * prey.length)]; if (v) { if (Math.random() < 0.6) kill(v); else v.wounds = Math.min(3, v.wounds + 1); } } },
  { id: "surge", w: 0.9, all: true, t: L("La tormenta avanza más rápido de lo previsto.", "The storm closes in faster than expected."),
    fx: ({ storm }) => { storm.r = Math.max(70, storm.r - storm.r0 * 0.1); } }
];

export const mapa = {
  id: "mapa",
  hidden: true, // se juega desde la Arena (con el mapa activado)
  T: [...reused, ...OWN],
  items: arena.items,
  pack: arena.pack,
  map: true,
  genMap,
  biomes: BIOMES,
  globals: GLOBALS,
  autoBase: {
    solo: [L("{A} decide quedarse en {Z} y levanta un refugio.", "{A} decides to stay in {Z} and builds a shelter."), L("{A} encuentra un buen rincón en {Z} y lo convierte en su guarida.", "{A} finds a good corner in {Z} and turns it into a den.")],
    group: [L("{A} y los suyos se instalan en {Z} y levantan una base.", "{A} and {A:their} group settle in {Z} and put up a base."), L("{A} y su grupo deciden hacerse fuertes en {Z}.", "{A} and {A:their} group decide to dig in at {Z}."), L("El grupo de {A} monta un campamento estable en {Z}.", "{A}'s group sets up a proper camp in {Z}.")]
  },
  baseShelter: L("{A} aguanta lo peor a cubierto en su base de {Z}.", "{A} rides out the worst under cover at {A:their} base in {Z}."),
  baseSafe: L("El peligro ronda {Z}, pero {A} está a salvo dentro de su base.", "Danger prowls {Z}, but {A} is safe inside {A:their} base."),
  teams: true,
  survival: true,
  minGroups: 2,
  ramp: 0.035,
  sizes: [1, 2, 3, 4],
  defSize: 1,
  color: "#17c9b4",
  name: L("Mapa abierto", "Open Map"),
  desc: L("Experimental: mapa al azar, zonas, tormenta que se cierra, bases y eventos globales.", "Experimental: random map, zones, a closing storm, bases and global events."),
  sizeLabel: L("Por equipo", "Per team"),
  groupName: (g) => L(`Equipo ${g + 1}`, `Team ${g + 1}`),
  phases(r) {
    if (r === 1) return [
      { id: "l", l: 0.14, t: L("El aterrizaje", "The Drop") },
      { id: "n", l: 0.12, t: L("Noche 1", "Night 1"), recap: true }
    ];
    return [
      { id: "d", l: 0.22, t: L(`Día ${r}`, `Day ${r}`) },
      { id: "n", l: 0.17, t: L(`Noche ${r}`, `Night ${r}`), recap: true }
    ];
  },
  travelText: {
    solo: L("{A} se desplaza hasta {Z}.", "{A} heads over to {Z}."),
    group: L("{A} y su grupo se mueven juntos hacia {Z}.", "{A} and {A:their} group move together towards {Z}."),
    flee: L("{A} huye de la tormenta hacia {Z}.", "{A} flees the storm towards {Z}.")
  },
  ruptureText: L("Sin nadie más a quien temer, {A} rompe el pacto entre {hA} y {hB}.", "With no one left to fear, {A} breaks the pact between {hA} and {hB}."),
  recap: L("Cañonazos", "Cannon shots"),
  win: L("{A} gana la partida", "{A} wins the match"),
  winSub: L("Último superviviente del mapa.", "Last survivor on the map."),
  winTeam: L("{hA} gana la partida", "{hA} wins the match"),
  winTeamSub: L("{A} ha sido su gran figura.", "{A} was their standout."),
  deathSfx: "cannon"
};

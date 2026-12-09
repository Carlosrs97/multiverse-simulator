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
const NAMES = {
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
export function genMap(n) {
  // El tamaño crece con la gente: unos dos o tres jugadores por casilla al empezar.
  const [w, h] = n <= 6 ? [3, 3] : n <= 10 ? [4, 3] : n <= 16 ? [4, 4] : n <= 24 ? [5, 4] : n <= 36 ? [6, 5] : n <= 52 ? [7, 5] : n <= 72 ? [8, 6] : [9, 7];
  const ids = Object.keys(BIOMES), tot = ids.reduce((s, k) => s + BIO_W[k], 0);
  const roll = () => { let r = Math.random() * tot; for (const k of ids) { r -= BIO_W[k]; if (r <= 0) return k; } return "forest"; };
  const seeds = Array.from({ length: Math.max(4, Math.round((w * h) / 2.7)) }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, b: i === 0 ? "lake" : roll() }));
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
  return { w, h, zones, adj };
}

const WATER = ["lake", "swamp"], GREEN = ["forest", "meadow"], ROCK = ["mountain", "caves"];
// Los eventos de día y noche de la Arena sirven, con su bioma cuando el texto lo pide.
const reused = arena.T.filter((t) => /[dn]/.test(t.ph) && !/Cornucopia|riada|flood/.test(t.es + t.en)).map((t) => {
  const tx = t.es;
  const bio = /río|arroyo|riada/.test(tx) ? WATER : /árbol|arbustos|conejo|raíces|claro/.test(tx) ? GREEN : /cueva|barranco|pozo/.test(tx) ? ROCK : null;
  return { ...t, ph: t.ph.replace(/[^dn]/g, ""), bio };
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
  T("d",1,"Un enjambre de avispas de {Z} persigue a {A} hasta el agotamiento.","A swarm of wasps in {Z} chases {A} to exhaustion.",{bio:["forest","meadow"],k:[0],w:0.6})
];

// Eventos globales: no hay fases fijas, pero el mapa puede sorprender en cualquier momento.
const GLOBALS = [
  { id: "meteor", w: 1, needPeople: true, t: L("Una lluvia de meteoritos golpea {Z}.", "A meteor shower hits {Z}."),
    fx: ({ z, here, kill, bases, raze }) => { here.forEach((p) => { if (Math.random() < 0.45) kill(p); }); bases.filter((b) => b.alive && b.z === z).forEach(raze); } },
  { id: "fog", w: 1.2, needPeople: true, t: L("Una niebla tóxica cubre {Z}.", "Toxic fog covers {Z}."),
    fx: ({ here }) => here.forEach((p) => { p.wounds = Math.min(3, p.wounds + 1); }) },
  { id: "cold", w: 0.8, all: true, t: L("Una helada cae sobre el mapa: quien no tiene saco de dormir lo pasa fatal.", "A frost falls on the map: anyone without a sleeping bag suffers."),
    fx: ({ all }) => all.forEach((p) => { if (!p.inv.includes("sleepingbag") && Math.random() < 0.4) p.wounds = Math.min(3, p.wounds + 1); }) },
  { id: "heat", w: 1, all: true, t: L("Una ola de calor seca todo el mapa.", "A heatwave dries out the whole map."),
    fx: ({ all }) => all.forEach((p) => { p.thirst += 1.5; }) },
  { id: "rain", w: 1, all: true, t: L("Llueve a cántaros: por fin hay agua para todos.", "It pours down: finally there's water for everyone."),
    fx: ({ all }) => all.forEach((p) => { p.thirst = 0; }) },
  { id: "drop", w: 1.6, t: L("Un paquete de suministros cae del cielo en {Z}.", "A supply drop falls from the sky in {Z}."),
    fx: ({ here, give, pick }) => here.forEach((p) => give(p, pick(["medkit", "food", "water", "bow", "spear", "axe", "shield", "torch", "binoculars", "explosives"]))) },
  { id: "quake", w: 0.8, needPeople: true, t: L("Un terremoto sacude {Z}.", "An earthquake shakes {Z}."),
    fx: ({ z, here, bases, raze }) => { bases.filter((b) => b.alive && b.z === z).forEach(raze); here.forEach((p) => { if (Math.random() < 0.5) p.wounds = Math.min(3, p.wounds + 1); }); } },
  { id: "beasts", w: 1, needPeople: true, t: L("Una manada de bestias arrasa {Z}.", "A pack of beasts tears through {Z}."),
    // Quien lleva antorcha las espanta.
    fx: ({ here, kill }) => { const prey = here.filter((p) => !p.inv.includes("torch")); const v = prey[Math.floor(Math.random() * prey.length)]; if (v) { if (Math.random() < 0.6) kill(v); else v.wounds = Math.min(3, v.wounds + 1); } } },
  { id: "surge", w: 0.9, all: true, t: L("La tormenta avanza más rápido de lo previsto.", "The storm closes in faster than expected."),
    fx: ({ storm }) => { storm.r = Math.max(70, storm.r - storm.r0 * 0.1); } }
];

export const mapa = {
  id: "mapa",
  T: [...reused, ...OWN],
  items: arena.items,
  pack: arena.pack,
  map: true,
  genMap,
  biomes: BIOMES,
  globals: GLOBALS,
  teams: true,
  survival: true,
  minGroups: 2,
  experimental: true,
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

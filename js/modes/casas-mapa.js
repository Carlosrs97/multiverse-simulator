// Guerra de Casas sobre el mapa.
// · Cada casa empieza en su castillo, en una zona distinta del reino.
// · La diplomacia y las intrigas llegan por cuervo a cualquier distancia;
//   lo físico (batallas, asesinatos, duelos) solo pasa si están en la misma zona.
// · En guerra, los ejércitos marchan hacia la casa enemiga y pueden sitiar castillos.
// · El "cierre" del mapa es el Invierno, que avanza desde los bordes.
// · La boda reúne a todo el mundo en el mismo sitio.
// En el texto, {Z} es la zona donde pasa el evento.
import { T, L } from "../engine.js";
import { casas } from "./casas.js";
import { genMap, BIOMES } from "./mapa.js";

const NAMES = {
  forest: [["Bosque Real","Royal Forest"],["Bosque del Lobo","Wolfwood"],["Arboleda de los Reyes","Kingsgrove"],["Robledal Viejo","Old Oakwood"],["Bosque de Ceniza","Ashwood"],["Espesura Negra","Blackthicket"],["Hayedo del Norte","North Beechwood"]],
  meadow: [["Campos de Trigo","Wheatfields"],["Valle Dorado","Golden Vale"],["Llanura del Rey","King's Plain"],["Prados Altos","High Pastures"],["Tierras de Labor","Farmlands"],["Vega del Río","Riverlands"],["Colinas Verdes","Green Hills"]],
  lake: [["Lago de la Reina","Queen's Lake"],["Puerto Gris","Grey Harbour"],["Bahía de los Cuervos","Raven Bay"],["Lago Espejo","Mirror Lake"],["Isla del Faro","Lighthouse Isle"],["Desembocadura","River Mouth"]],
  swamp: [["Ciénaga del Ahorcado","Hangman's Bog"],["Marismas","Saltmarsh"],["Pantano de las Brujas","Witch Fen"],["Juncales","Reedlands"],["Lodazal","Mire"]],
  mountain: [["Paso del Lobo","Wolf Pass"],["Picos Helados","Frozen Peaks"],["Risco del Dragón","Dragon's Crag"],["Montañas Grises","Grey Mountains"],["Desfiladero Rojo","Red Gorge"],["Cumbre del Vigía","Watcher's Peak"]],
  ruins: [["Fortaleza en Ruinas","Ruined Keep"],["Abadía Quemada","Burnt Abbey"],["Ciudad Vieja","Old Town"],["Torre del Mago","Wizard's Tower"],["Murallas Caídas","Fallen Walls"],["Anfiteatro","Amphitheatre"]],
  desert: [["Tierras Rojas","Red Wastes"],["Mar de Arena","Sand Sea"],["Oasis Perdido","Lost Oasis"],["Llanuras de Sal","Salt Plains"],["Cañón del Sol","Sun Canyon"]],
  caves: [["Minas de Plata","Silver Mines"],["Cavernas del Eco","Echo Caverns"],["Criptas","Crypts"],["Grutas del Rey","King's Grottoes"],["Sima del Dragón","Dragon's Pit"]]
};

const OWN = [
  // ---- castillos y campamentos ----
  T("c",1,"{A} pasa revista a la guarnición del castillo de {hA} en {Z}.","{A} inspects the garrison of {hA}'s castle in {Z}.",{req:(X,a)=>X.hasBase(a),xp:[0],fx:(X,a)=>X.stat(a,"army",3)}),
  T("c",1,"{A} manda reforzar las murallas del castillo de {hA}.","{A} orders the walls of {hA}'s castle reinforced.",{req:(X,a)=>X.hasBase(a)&&X.H(a).wealth>=15,fx:(X,a)=>{X.stat(a,"wealth",-6);X.stat(a,"army",6)}}),
  T("c",2,"{A} recibe en su castillo de {Z} a {B}, de {hB}. Brindan por la paz… de momento.","{A} welcomes {B} of {hB} to {A:their} castle in {Z}. They toast to peace… for now.",{req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b),fx:(X,a,b)=>{X.both(a,b,15);X.stat(a,"diplo",5);X.stat(b,"diplo",5)}}),
  T("w",2,"{A} levanta un campamento fortificado en {Z} junto a {B}.","{A} raises a fortified camp in {Z} alongside {B}.",{kind:"base",req:(X,a,b)=>X.map&&X.sameSide(a,b)&&!X.hasBase(a),fx:(X,a,b)=>X.buildBase([a,b])}),
  T("w",1,"{A} planta su tienda en {Z} y ondea el estandarte de {hA}.","{A} pitches a tent in {Z} and raises {hA}'s banner.",{kind:"base",req:(X,a)=>X.map&&!X.hasBase(a),fx:(X,a)=>X.buildBase([a])}),
  T("w",2,"{A} pone sitio al castillo de {hB} en {Z}. Tras días de asedio, las murallas caen.","{A} lays siege to {hB}'s castle in {Z}. After days of siege, the walls fall.",{kind:"raid",w:4,req:(X,a,b)=>X.enemyBase(a,b)&&X.hs(a,b)==="war",fx:(X,a,b)=>{X.razeBase(a,b);X.stat(b,"army",-12);X.stat(a,"wealth",10)}}),
  T("w",2,"{A} defiende las murallas de {hA} y {B} tiene que retirarse.","{A} defends {hA}'s walls and {B} has to fall back.",{w:3,wound:[1],xp:[0],req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b)}),
  T("w",2,"{A} cae defendiendo el castillo de {hA} frente a {B}.","{A} falls defending {hA}'s castle against {B}.",{k:[0],by:[1],req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b)}),
  T("w",2,"{A} ofrece a {B} rendir el castillo a cambio de su vida. {B} acepta.","{A} offers {B} the castle in exchange for {A:their} life. {B} accepts.",{req:(X,a,b)=>X.hasBase(a)&&!X.sameSide(a,b)&&X.H(a).army<X.H(b).army,fx:(X,a,b)=>{X.razeBase(b,a);X.stat(b,"wealth",12);X.stat(a,"diplo",-6)}}),
  // ---- marchas y terreno ----
  T("w",1,"El ejército de {hA}, con {A} al frente, acampa en {Z}.","{hA}'s army, led by {A}, makes camp in {Z}.",{xp:[0]}),
  T("w",2,"{A} tiende una emboscada a {B} en la espesura de {Z}.","{A} ambushes {B} in the thick of {Z}.",{bio:["forest"],k:[1],by:[0]}),
  T("w",2,"{A} y sus jinetes barren a los hombres de {B} en las llanuras de {Z}.","{A} and {A:their} riders sweep through {B}'s men on the plains of {Z}.",{bio:["meadow"],wound:[1],xp:[0],fx:(X,a,b)=>X.stat(b,"army",-8)}),
  T("w",1,"{A} cruza {Z} por un paso helado. Pierde hombres, pero llega antes.","{A} crosses {Z} through a frozen pass. Men are lost, but {A:they} arrives first.",{bio:["mountain"],xp:[0],fx:(X,a)=>X.stat(a,"army",-4)}),
  T("w",2,"{A} hace rodar rocas sobre el ejército de {B} desde lo alto de {Z}.","{A} rolls boulders onto {B}'s army from the heights of {Z}.",{bio:["mountain"],k:[1],by:[0],w:0.8}),
  T("w",1,"El ejército de {hA} se hunde en el barro de {Z}. {A} lo saca a duras penas.","{hA}'s army gets bogged down in {Z}. {A} barely pulls it out.",{bio:["swamp"],fx:(X,a)=>X.stat(a,"army",-5)}),
  T("w",2,"{A} empuja a {B} al pantano de {Z}. Con la armadura, no sale.","{A} shoves {B} into the bog of {Z}. In armor, {B:they} never comes up.",{bio:["swamp"],k:[1],by:[0],w:0.7}),
  T("w",1,"{A} requisa barcos en {Z} y lleva a sus tropas por agua.","{A} seizes ships in {Z} and moves the troops by water.",{bio:["lake"],xp:[0]}),
  T("w",2,"{A} hunde la flota de {hB} en {Z} con flechas incendiarias.","{A} sinks {hB}'s fleet in {Z} with fire arrows.",{bio:["lake"],fx:(X,a,b)=>{X.stat(b,"army",-10);X.add(b,a,-25)}}),
  T("w",1,"{A} encuentra oro olvidado en las minas de {Z}.","{A} finds forgotten gold in the mines of {Z}.",{bio:["caves"],fx:(X,a)=>X.stat(a,"wealth",14)}),
  T("w",2,"{A} y {B} se pierden en las galerías de {Z}. Solo sale {A}.","{A} and {B} get lost in the tunnels of {Z}. Only {A} comes out.",{bio:["caves"],k:[1]}),
  T("w",1,"La sed diezma al ejército de {hA} en {Z}.","Thirst decimates {hA}'s army in {Z}.",{bio:["desert"],fx:(X,a)=>X.stat(a,"army",-8)}),
  T("w",1,"{A} encuentra un oasis en {Z} y salva a sus hombres.","{A} finds an oasis in {Z} and saves {A:their} men.",{bio:["desert"],xp:[0],fx:(X,a)=>X.stat(a,"army",4)}),
  T("w",1,"Entre las ruinas de {Z}, {A} encuentra un viejo libro de estrategia.","Among the ruins of {Z}, {A} finds an old book of strategy.",{bio:["ruins"],xp:[0],fx:(X,a)=>X.lv(a,1)}),
  T("w",2,"{A} y {B} se cruzan con sus ejércitos en {Z}, se miden… y deciden no luchar hoy.","{A} and {B} meet with their armies in {Z}, size each other up… and decide not to fight today.",{w:1.2}),
  T("w",2,"Los exploradores de {A} descubren el campamento de {B} en {Z}.","{A}'s scouts uncover {B}'s camp in {Z}.",{xp:[0],req:(X,a,b)=>!X.sameSide(a,b)}),
  T("w",3,"{A} y {B} atrapan a {C} entre dos fuegos en {Z}.","{A} and {B} trap {C} between two fires in {Z}.",{k:[2],by:[0,1],side:[[0,1]]}),
  // ---- territorio ----
  T("c",2,"{A} vende a {hB} unas tierras fronterizas para llenar las arcas de {hA}.","{A} sells border lands to {hB} to fill {hA}'s coffers.",{w:1.6,req:(X,a,b)=>X.lands(a)>2&&!X.sameSide(a,b)&&X.H(b).wealth>=25,fx:(X,a,b)=>{if(X.cede(a,b)){X.stat(a,"wealth",14);X.stat(b,"wealth",-14)}},kind:"land"}),
  T("c",2,"Un matrimonio concertado entre {A} y {B}: {hA} entrega tierras como dote.","An arranged marriage between {A} and {B}: {hA} hands over lands as a dowry.",{w:1,req:(X,a,b)=>X.lands(a)>2&&!X.sameSide(a,b)&&X.hs(a,b)!=="war",fx:(X,a,b)=>{X.cede(a,b);X.setHs(a,b,"ally");X.both(a,b,30)},kind:"land"}),
  T("c",2,"{A} firma la paz con {hB} a cambio de unas tierras.","{A} makes peace with {hB} in exchange for some lands.",{w:2,req:(X,a,b)=>X.hs(a,b)==="war"&&X.H(a).army<X.H(b).army&&X.lands(a)>1,fx:(X,a,b)=>{if(X.cede(a,b))X.setHs(a,b,"none")},kind:"land"}),
  T("c",2,"{A} reclama ante la corte unas tierras de {hB}. Se las conceden.","{A} lays claim before the court to lands of {hB}. They're granted.",{w:0.8,req:(X,a,b)=>X.lands(b)>2&&X.H(a).diplo>X.H(b).diplo,fx:(X,a,b)=>{X.cede(b,a);X.add(b,a,-25)},kind:"land"}),
  T("c",1,"{A} reparte tierras entre sus vasallos: {hA} gana lealtad.","{A} grants lands to vassals: {hA} gains loyalty.",{req:(X,a)=>X.lands(a)>3,fx:(X,a)=>{X.stat(a,"army",6);X.stat(a,"diplo",4)}}),
  T("c",1,"Los campesinos de {hA} se rebelan: {A} pierde el control de una comarca.","{hA}'s peasants rebel: {A} loses control of a region.",{w:0.8,req:(X,a)=>X.lands(a)>2&&X.H(a).wealth<35,fx:(X,a)=>X.loseLand(a),kind:"land"}),
  T("c",1,"{A} construye una atalaya en la frontera de {hA}.","{A} builds a watchtower on {hA}'s border.",{req:(X,a)=>X.lands(a)>1,xp:[0],fx:(X,a)=>X.stat(a,"army",4)}),
  T("w",1,"{A} planta el estandarte de {hA} en {Z}: ahora es suya.","{A} plants {hA}'s banner in {Z}: it's theirs now.",{w:2,req:(X,a)=>X.neutralHere(a),fx:(X,a)=>X.claim(a),kind:"land"}),
  T("w",2,"{A} arrebata {Z} a {hB} tras derrotar a {B}.","{A} takes {Z} from {hB} after defeating {B}.",{w:2.5,req:(X,a,b)=>X.hs(a,b)==="war"&&X.landHere(a)===b.g,wound:[1],xp:[0],fx:(X,a)=>X.claim(a),kind:"land"}),
  T("w",2,"{A} defiende {Z}, tierra de {hA}, y {B} tiene que retirarse.","{A} defends {Z}, land of {hA}, and {B} has to retreat.",{w:2,req:(X,a,b)=>X.ownsHere(a)&&!X.sameSide(a,b),wound:[1]}),
  T("w",1,"{A} quema las cosechas de {Z} para que {hB} no las aproveche.","{A} burns the crops of {Z} so the enemy can't use them.",{req:(X,a)=>X.enemyLandHere(a),fx:(X,a)=>X.stat(a,"diplo",-4)}),
  T("w",1,"{A} saquea {Z} y vuelve con un buen botín.","{A} plunders {Z} and returns with rich spoils.",{w:1.5,req:(X,a)=>X.enemyLandHere(a),fx:(X,a)=>X.stat(a,"wealth",10)}),
  T("w",2,"Los aldeanos de {Z} esconden a {A} de los soldados de {B}.","The villagers of {Z} hide {A} from {B}'s soldiers.",{req:(X,a,b)=>X.ownsHere(a)&&!X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-5)}),

  // ---- invierno ----
  T("c",1,"El invierno se acerca a {Z}: {A} manda llenar los graneros.","Winter approaches {Z}: {A} orders the granaries filled.",{fx:(X,a)=>X.stat(a,"wealth",-4)}),
  T("w",1,"{A} lleva a sus tropas a cuarteles de invierno antes de que llegue el frío.","{A} takes the troops into winter quarters before the cold arrives.",{xp:[0]}),
  // ---- tanda nueva con mapa ----
  T("w",2,"El ejército de {hA}, con {A} al frente, intercepta a los exploradores de {hB} en {Z}.","{hA}'s army, led by {A}, intercepts {hB}'s scouts in {Z}.",{wound:[1],req:(X,a,b)=>X.hs(a,b)==="war"}),
  T("w",1,"{A} construye un puente sobre el río de {Z} para que pase el ejército.","{A} builds a bridge over the river in {Z} so the army can cross.",{bio:["lake","swamp"],xp:[0],fx:(X,a)=>X.stat(a,"army",3)}),
  T("w",1,"{A} recluta a los campesinos de {Z} para {hA}.","{A} recruits the peasants of {Z} for {hA}.",{req:(X,a)=>X.ownsHere(a),fx:(X,a)=>X.stat(a,"army",7)}),
  T("w",1,"{A} quema los puentes de {Z} para frenar al enemigo.","{A} burns the bridges of {Z} to slow the enemy.",{xp:[0]}),
  T("c",1,"Un cuervo trae a {A} noticias de {Z}: la frontera está tranquila.","A raven brings {A} news from {Z}: the border is quiet.",{}),
  T("c",2,"{A} envía a {B} un cuervo con una amenaza.","{A} sends {B} a raven with a threat.",{req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-15)}),
  T("c",2,"{A} y {B} se cartean en secreto durante meses. Nadie lo sabe.","{A} and {B} exchange secret letters for months. No one knows.",{req:(X,a,b)=>!X.sameSide(a,b)&&X.avg(a,b)>=10,fx:(X,a,b)=>X.both(a,b,18)})
];

const GLOBALS = [
  { id: "blizzard", w: 1.2, needPeople: true, t: L("Una ventisca azota {Z}.", "A blizzard lashes {Z}."),
    fx: ({ here, safe }) => here.forEach((p) => { if (!safe(p) && Math.random() < 0.5) p.wounds = Math.min(3, p.wounds + 1); }) },
  { id: "plague", w: 0.9, needPeople: true, t: L("La peste llega a {Z}.", "The plague reaches {Z}."),
    fx: ({ here, kill, safe }) => here.forEach((p) => { if (!safe(p) && Math.random() < 0.3) kill(p); }) },
  { id: "dragon", w: 0.6, needPeople: true, t: L("Un dragón sobrevuela {Z} y lo arrasa todo.", "A dragon flies over {Z} and burns everything."),
    fx: ({ z, here, kill, safe, bases, raze }) => { bases.filter((b) => b.alive && b.z === z && Math.random() < 0.35).forEach(raze); here.forEach((p) => { if (!safe(p) && Math.random() < 0.4) kill(p); }); } },
  { id: "bandits", w: 1, needPeople: true, t: L("Una banda de forajidos asalta {Z}.", "A band of outlaws raids {Z}."),
    fx: ({ here, kill, safe }) => { const prey = here.filter((p) => !safe(p)); const v = prey[Math.floor(Math.random() * prey.length)]; if (v) { if (Math.random() < 0.4) kill(v); else v.wounds = Math.min(3, v.wounds + 1); } } },
  { id: "harvest", w: 1, all: true, t: L("Una buena cosecha llena los graneros de todo el reino.", "A good harvest fills granaries across the realm."),
    fx: ({ all }) => all.forEach((p) => { p.hunger = 0; }) },
  { id: "flood", w: 0.7, needPeople: true, t: L("El río se desborda en {Z}.", "The river floods {Z}."),
    fx: ({ here, safe }) => here.forEach((p) => { if (!safe(p) && Math.random() < 0.4) p.wounds = Math.min(3, p.wounds + 1); }) },
  { id: "winter", w: 0.9, all: true, t: L("Un invierno crudo azota el reino: los ejércitos sufren.", "A harsh winter strikes the realm: the armies suffer."),
    fx: ({ all, safe }) => all.forEach((p) => { if (!safe(p) && Math.random() < 0.25) p.wounds = Math.min(3, p.wounds + 1); }) }
];

export const casasMapa = {
  ...casas,
  id: "casasMapa",
  hidden: true, // se juega desde Guerra de Casas (con el mapa activado)
  T: [...casas.T, ...OWN],
  map: true,
  noStorm: true, // el cierre del mapa solo existe en la Arena
  castles: true,
  genMap: (n) => genMap(Math.max(n, 10), NAMES),
  biomes: BIOMES,
  globals: GLOBALS,
  phases(r) { return casas.phases(r).map((p) => (p.id === "b" ? { ...p, gather: true } : p)); },
  travelText: {
    solo: L("{A} cabalga hasta {Z}.", "{A} rides to {Z}."),
    group: L("Las tropas de {hA}, con {A} al frente, marchan hacia {Z}.", "{hA}'s troops, led by {A}, march towards {Z}."),
    flee: L("{A} huye del Invierno hacia {Z}.", "{A} flees the Winter towards {Z}.")
  },
  autoBase: {
    solo: L("{A} se instala en {Z} y levanta un campamento.", "{A} settles in {Z} and raises a camp."),
    group: L("{A} y los suyos levantan un campamento fortificado en {Z}.", "{A} and {A:their} people raise a fortified camp in {Z}.")
  },
  baseShelter: L("{A} aguanta lo peor tras los muros de {hA} en {Z}.", "{A} rides out the worst behind {hA}'s walls in {Z}."),
  baseSafe: L("El peligro ronda {Z}, pero {A} está a salvo tras sus muros.", "Danger prowls {Z}, but {A} is safe behind {A:their} walls."),
  surv: {
    stormHurt: L("El frío del Invierno alcanza a {A}, que aún no ha salido de allí.", "The Winter's cold catches {A}, who hasn't made it out yet."),
    stormDie: L("El Invierno se lleva a {A}.", "The Winter takes {A}.")
  },
  storm: {
    lbl: L("Invierno", "Winter"),
    inStorm: L("bajo el Invierno", "under the Winter"),
    brief: (n) => (n <= 1 ? L("El Invierno lo ha cubierto casi todo: queda una sola tierra a salvo.", "Winter has covered almost everything: a single safe land remains.") : L(`El Invierno avanza: quedan ${n} tierras a salvo.`, `Winter advances: ${n} safe lands remain.`))
  },
  territory: true,
  battleText: {
    intro: [
      L("Los cuernos de guerra resuenan en {Z}: el ejército de {hA}, con {A} al frente, avanza contra el de {hB}, liderado por {B}.", "War horns echo across {Z}: {hA}'s army, led by {A}, advances on {hB}'s, led by {B}."),
      L("En {Z}, dos ejércitos se miran a través del campo. {A} alza el estandarte de {hA}; {B}, el de {hB}.", "In {Z}, two armies face each other across the field. {A} raises {hA}'s banner; {B}, {hB}'s."),
      L("Amanece sobre {Z} y los ejércitos de {hA} y {hB} forman en línea. {A} y {B} cabalgan al frente.", "Dawn breaks over {Z} as {hA}'s and {hB}'s armies form their lines. {A} and {B} ride at the front.")
    ],
    win: [
      L("La batalla de {Z} dura todo el día. Al caer la noche, {A} y {hA} siguen en pie; {B} se retira con lo que queda de {hB}.", "The battle of {Z} lasts all day. At nightfall, {A} and {hA} still stand; {B} withdraws with what's left of {hB}."),
      L("Choque de acero en {Z}: {A} rompe el flanco de {hB} y {B} tiene que ordenar la retirada.", "Steel clashes in {Z}: {A} breaks {hB}'s flank and {B} has to order the retreat."),
      L("{A} resiste la carga de {hB} en {Z} y contraataca. El campo es de {hA}.", "{A} withstands {hB}'s charge in {Z} and strikes back. The field belongs to {hA}.")
    ],
    rout: [
      L("¡Desbandada en {Z}! La caballería de {hA}, con {A} en cabeza, arrasa al ejército de {hB}. {B} huye a duras penas.", "A rout in {Z}! {hA}'s cavalry, with {A} at its head, crushes {hB}'s army. {B} barely escapes."),
      L("Masacre en {Z}: el ejército de {hB} se desmorona ante {A}. Los cuervos tendrán festín.", "Slaughter in {Z}: {hB}'s army collapses before {A}. The crows will feast.")
    ]
  },
  landText: {
    claim: L("{A} toma {Z} para {hA}: tierras sin señor que ahora tienen dueño.", "{A} takes {Z} for {hA}: masterless lands that now have an owner."),
    conquer: L("{A} conquista {Z} para {hA}. Nadie de la casa rival estaba allí para defenderla.", "{A} conquers {Z} for {hA}. No one from the rival house was there to defend it.")
  },
  castleName: L("Castillo", "Castle"),
  gatherText: L("Todas las casas acuden a la boda en {Z}.", "Every house travels to the wedding in {Z}."),
  homeText: L("Tras la boda, cada casa vuelve a sus tierras.", "After the wedding, every house returns to its lands."),
  winSub: L("{A} se sienta en el Trono de Ceniza.", "{A} takes the Ash Throne.")
};

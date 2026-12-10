// Apocalipsis Zombi — grupos de supervivientes en un mundo lleno de caminantes.
// Inspiración libre en las historias de apocalipsis zombi; sin personajes ni nombres de ninguna obra.
// · Mapa al azar: ciudad, granjas, bosques, túneles, carreteras…
// · Caminantes en el mapa: deambulan hacia donde hay gente, atacan, muerden y devoran.
// · Quien muere puede levantarse como caminante en la siguiente fase, salvo que su cadáver quede
//   destruido (disparo en la cabeza, fuego, explosión) o alguien le dé el golpe de gracia.
// · Una mordedura acaba transformando a quien la sufre, salvo amputación a tiempo.
// · El "cierre" del mapa es la gran horda, que avanza desde los bordes.
// En el texto, {Z} es la zona donde pasa el evento.
import { T, L } from "../engine.js";
import { ITEMS } from "./arena.js";
import { specialItems } from "./companions.js";
import { mapa, genMap } from "./mapa.js";

// Los mismos objetos, con nombres de apocalipsis.
const Z_ITEMS = {
  ...ITEMS,
  ...specialItems("zombis"),
  bow: { ...ITEMS.bow, es: "Ballesta", en: "Crossbow", use: L("Silenciosa: abate caminantes sin atraer a más.", "Silent: takes down walkers without drawing more.") },
  spear: { ...ITEMS.spear, es: "Machete", en: "Machete", use: L("Para caminantes cuerpo a cuerpo.", "For walkers up close.") },
  axe: { ...ITEMS.axe, es: "Hacha", en: "Axe", use: L("Abre cráneos y puertas; también sirve para amputar.", "Splits skulls and doors; also used to amputate.") },
  knife: { ...ITEMS.knife, use: L("Rematar caminantes sin ruido; en un apuro, amputar.", "Finish walkers silently; in a pinch, amputate.") },
  torch: { ...ITEMS.torch, es: "Linterna", en: "Flashlight", use: L("Moverse de noche y por túneles.", "Move at night and through tunnels.") },
  shield: { ...ITEMS.shield, es: "Equipo antidisturbios", en: "Riot gear", use: L("Evita una mordedura o un golpe mortal y se rompe.", "Stops one bite or deadly blow, then breaks.") },
  flare: { ...ITEMS.flare, es: "Bengala", en: "Flare", use: L("Pedir auxilio… o atraer a la horda lejos de ti.", "Call for help… or lure the horde away from you.") },
  explosives: { ...ITEMS.explosives, es: "Granadas", en: "Grenades", use: L("Despejar hordas enteras y volar bases.", "Clear whole hordes and blow up bases.") },
  poison: { ...ITEMS.poison, es: "Antibióticos", en: "Antibiotics", use: L("Bajan la fiebre; para mordidos, solo retrasan lo inevitable.", "Bring fever down; for the bitten, they only delay the inevitable.") }
};

// Un mundo sobre todo urbano: ciudad y barrios por todas partes, con algo de campo alrededor.
const BIOMES = {
  city:     { c: "#555b68", n: L("Ciudad", "City") },
  suburb:   { c: "#7d7466", n: L("Barrios", "Suburbs") },
  forest:   { c: "#2f6b3a", n: L("Bosque", "Woods") },
  meadow:   { c: "#6f8f3a", n: L("Granjas", "Farmland") },
  lake:     { c: "#2c6fa6", n: L("Embalse", "Reservoir") },
  swamp:    { c: "#3f5a4a", n: L("Pantano", "Swamp") },
  mountain: { c: "#6d6a73", n: L("Colinas", "Hills") },
  ruins:    { c: "#7a5c46", n: L("Zona arrasada", "Wasteland") },
  desert:   { c: "#b08a4a", n: L("Carretera", "Highway") },
  caves:    { c: "#45404f", n: L("Túneles", "Tunnels") }
};
const WEIGHTS = { city: 5, suburb: 3.5, desert: 1.4, meadow: 1.3, caves: 1, forest: 1, ruins: 0.8, lake: 0.5, mountain: 0.4, swamp: 0.3 };
// Comunidades de supervivientes: lugares amurallados donde se comercia, se acoge… o se expulsa.
const COMM_NAMES = [["El Santuario","The Sanctuary"],["La Colonia","The Colony"],["El Reino","The Kingdom"],["La Cima","The Hilltop"],["El Refugio","The Haven"],["Ciudad Muralla","Wall Town"]];
const NAMES = {
  city: [["Centro","Downtown"],["Hospital General","General Hospital"],["Centro Comercial","Shopping Mall"],["Comisaría","Police Station"],["Ayuntamiento","City Hall"],["Estación de Tren","Train Station"],["Rascacielos","High-Rise"],["Hotel Abandonado","Abandoned Hotel"],["Universidad","University"],["Estadio","Stadium"],["Mercado Central","Central Market"],["Biblioteca","Library"],["Edificio de Oficinas","Office Block"],["Aparcamiento","Parking Garage"],["Cuartel de Bomberos","Fire Station"],["Plaza Mayor","Main Square"],["Barrio Chino","Chinatown"],["Puerto","Docks"],["Fábrica","Factory"],["Polígono Industrial","Industrial Park"]],
  suburb: [["Barrio Residencial","Suburbs"],["Urbanización","Housing Estate"],["Colegio","School"],["Iglesia","Church"],["Supermercado","Supermarket"],["Gasolinera","Gas Station"],["Centro de Salud","Clinic"],["Bloques de Pisos","Apartment Blocks"],["Calle Mayor","Main Street"],["Polideportivo","Sports Center"],["Ferretería","Hardware Store"],["Farmacia","Pharmacy"],["Chalés","Cul-de-sac"],["Parque","Park"]],
  forest: [["Bosque del Norte","North Woods"],["Pinar","Pine Woods"],["Campamento de Verano","Summer Camp"],["Coto de Caza","Hunting Grounds"],["Bosque Quemado","Burnt Woods"],["Arboleda","Grove"]],
  meadow: [["La Granja","The Farm"],["Huertos","Orchards"],["Granero Rojo","Red Barn"],["Rancho","Ranch"],["Campos de Maíz","Cornfields"],["Vivero","Plant Nursery"]],
  lake: [["Embalse","Reservoir"],["Puerto Deportivo","Marina"],["Lago del Campamento","Camp Lake"],["Presa","Dam"],["Muelle","Pier"]],
  swamp: [["Pantano","Swamp"],["Marismas","Marshes"],["Depuradora","Water Plant"],["Ciénaga","Bog"]],
  mountain: [["Colinas","Hills"],["Cantera","Quarry"],["Mirador","Lookout"],["Antena de Radio","Radio Tower"],["Paso de Montaña","Mountain Pass"]],
  ruins: [["La Prisión","The Prison"],["Base Militar","Military Base"],["Aeropuerto","Airport"],["Centro de Control","Control Center"],["Barrio en Llamas","Burning District"],["Zona Cero","Ground Zero"]],
  desert: [["Autopista","Highway"],["Atasco","Traffic Jam"],["Área de Servicio","Rest Stop"],["Vías del Tren","Train Tracks"],["Puente","Bridge"]],
  caves: [["Metro","Subway"],["Alcantarillas","Sewers"],["Túnel","Tunnel"],["Búnker","Bunker"],["Aparcamiento Subterráneo","Underground Parking"]]
};

// Se reutilizan los eventos del mapa que encajan (sin cosas de la arena ni de la tormenta).
const BAD = /otra partida|another game|patrocin|sponsor|vigilante|Gamemaker|tribut|Cornucopia|arena|cámara|camera|tormenta|storm|selfie|paracaídas|parachute|monos mutantes|mutant|aterriza|landing|drop/i;
const reused = mapa.T.filter((t) => t.ph !== "l" && !BAD.test(t.es + t.en)).map((t) => (t.bio && t.bio.includes("ruins") ? { ...t, bio: [...t.bio, "city", "suburb"] } : t));

const W = (X, a) => X.walkers(a) > 0;
const URBAN = ["city", "suburb", "ruins"];
const OWN = [
  // ---- el brote (primera fase) ----
  T("l",1,"{A} se despierta sol{A:o} en {Z}. Ya no queda nadie normal.","{A} wakes up alone in {Z}. There's no one normal left.",{}),
  T("l",1,"{A} se encierra en {Z} y ve por la ventana cómo cae la ciudad.","{A} locks {A:themselves} in at {Z} and watches the city fall from the window.",{}),
  T("l",1,"{A} saquea {Z} en los primeros minutos del caos.","{A} loots {Z} in the first minutes of the chaos.",{get:["food","water","knife"]}),
  T("l",1,"{A} encuentra un arma en la guantera de un coche abandonado en {Z}.","{A} finds a weapon in the glovebox of an abandoned car in {Z}.",{get:"bow"}),
  T("l",2,"{A} y {B} huyen juntos de {Z} mientras todo arde.","{A} and {B} flee {Z} together as everything burns.",{fx:(X,a,b)=>X.both(a,b,15)}),
  T("l",2,"{A} saca a {B} de un coche rodeado de caminantes en {Z}.","{A} pulls {B} out of a car surrounded by walkers in {Z}.",{fx:(X,a,b)=>{X.add(b,a,40);X.mem(b,"saved",{b:a})}}),
  T("l",1,"{A} ve a su vecino levantarse… y morder a otro. Entiende las reglas enseguida.","{A} sees a neighbor get up… and bite someone. {A:they} gets the rules right away.",{xp:[0]}),
  T("l",1,"{A} no llega a entender lo que pasa en {Z}.","{A} never understands what's happening in {Z}.",{k:[0],w:0.6}),
  T("l",3,"{A}, {B} y {C} se atrincheran en {Z}.","{A}, {B} and {C} barricade themselves in {Z}.",{side:true,fx:(X,a,b,c)=>{X.both(a,b,10);X.both(a,c,10);X.both(b,c,10)}}),
  T("l",1,"{A} coge todo lo que puede de la farmacia de {Z}.","{A} grabs everything {A:they} can from the pharmacy in {Z}.",{get:["medkit","poison"]}),

  // ---- caminantes ----
  T("dn",1,"{A} abate a un caminante en {Z} sin hacer ruido.","{A} takes down a walker in {Z} without a sound.",{w:3,xp:[0],req:W,fx:(X,a)=>X.killWalkers(a,1)}),
  T("dn",1,"{A} limpia {Z} de caminantes con la ballesta.","{A} clears {Z} of walkers with the crossbow.",{w:3,need:"bow",xp:[0],req:W,fx:(X,a)=>X.killWalkers(a,3)}),
  T("dn",1,"{A} abre cráneos con el hacha en {Z}. Ya ni le tiembla el pulso.","{A} splits skulls with the axe in {Z}. {A:their} hand doesn't even shake anymore.",{w:2,need:"axe",xp:[0],req:W,fx:(X,a)=>X.killWalkers(a,2)}),
  T("dn",2,"{A} y {B} se cubren las espaldas y despejan {Z}.","{A} and {B} cover each other's backs and clear {Z}.",{w:3,side:[[0,1]],xp:[0,1],req:W,fx:(X,a,b)=>{X.killWalkers(a,4);X.both(a,b,10)}}),
  T("dn",1,"{A} se embadurna de sangre de caminante y cruza {Z} entre ellos sin que le noten.","{A} smears {A:themselves} with walker guts and crosses {Z} among them unnoticed.",{w:1.5,xp:[0],req:W}),
  T("dn",2,"{A} y {B} se untan de tripas de caminante para cruzar la horda de {Z}. Funciona.","{A} and {B} cover themselves in walker guts to cross the horde in {Z}. It works.",{w:1.2,req:W,fx:(X,a,b)=>X.both(a,b,12)}),
  T("dn",1,"{A} se queda sin balas en {Z} y tiene que correr.","{A} runs out of ammo in {Z} and has to run.",{req:W}),
  T("dn",1,"Un caminante atrapa a {A} en {Z}. Le muerde en el brazo.","A walker grabs {A} in {Z}. It bites {A:their} arm.",{w:2,req:(X,a)=>W(X,a)&&!X.bitten(a),fx:(X,a)=>X.bite(a),wound:[0],kind:"bite"}),
  T("dn",2,"{A} se interpone y el caminante muerde a {A} en lugar de a {B}.","{A} steps in and the walker bites {A} instead of {B}.",{w:1,req:(X,a,b)=>W(X,a)&&!X.bitten(a)&&X.avg(a,b)>=30,fx:(X,a,b)=>{X.bite(a);X.add(b,a,50);X.mem(b,"saved",{b:a})},kind:"bite"}),
  T("dn",1,"Los caminantes de {Z} rodean a {A}. No hay salida.","The walkers in {Z} surround {A}. There's no way out.",{w:1.5,k:[0],req:W,kind:"eaten"}),
  T("dn",2,"{A} empuja a {B} hacia los caminantes de {Z} para escapar.","{A} shoves {B} toward the walkers in {Z} to escape.",{w:1.2,k:[1],by:[0],req:(X,a,b)=>W(X,a)&&!X.sameSide(a,b),kind:"betray"}),
  T("dn",2,"{A} usa a {B} de cebo para los caminantes de {Z}.","{A} uses {B} as bait for the walkers in {Z}.",{w:0.8,k:[1],by:[0],req:(X,a,b)=>W(X,a)&&!X.sameSide(a,b)}),
  T("dn",1,"{A} encuentra a un caminante atrapado bajo un coche en {Z} y le deja ahí.","{A} finds a walker pinned under a car in {Z} and leaves it there.",{}),
  T("dn",1,"{A} atrae a los caminantes de {Z} con una bengala lejos de su grupo.","{A} lures the walkers in {Z} away from the group with a flare.",{need:"flare",use:true,req:W,xp:[0],fx:(X,a)=>X.killWalkers(a,4)}),
  T("dn",1,"{A} vuela con una granada a todo un grupo de caminantes en {Z}.","{A} blows up a whole pack of walkers in {Z} with a grenade.",{need:"explosives",use:true,req:W,xp:[0],fx:(X,a)=>X.killWalkers(a,6)}),
  T("dn",1,"El ruido de {A} atrae a más caminantes a {Z}.","{A}'s noise draws more walkers to {Z}.",{w:1.5,fx:(X,a)=>X.spawnWalkers(a,2)}),
  T("dn",1,"{A} oye gemidos al otro lado de la puerta en {Z}. No la abre.","{A} hears moaning behind the door in {Z}. {A:they} doesn't open it.",{}),
  T("dn",2,"{A} y {B} encuentran una tienda marcada con \"NO ABRIR. MUERTOS DENTRO\". La abren.","{A} and {B} find a store marked \"DON'T OPEN. DEAD INSIDE\". They open it.",{w:0.8,fx:(X,a)=>X.spawnWalkers(a,3)}),
  T("dn",2,"{A} y {B} encuentran una tienda marcada con \"NO ABRIR. MUERTOS DENTRO\". Solo sale {A}.","{A} and {B} find a store marked \"DON'T OPEN. DEAD INSIDE\". Only {A} comes out.",{w:0.5,k:[1]}),
  T("n",1,"Un caminante se cuela en el campamento de {A} mientras duerme. Se despierta a tiempo.","A walker gets into {A}'s camp while {A:they} sleeps. {A:they} wakes up in time.",{fx:(X,a)=>X.killWalkers(a,1)}),
  T("n",1,"Un caminante se cuela en el campamento de {A} mientras duerme.","A walker gets into {A}'s camp while {A:they} sleeps.",{k:[0],w:0.7,kind:"eaten"}),
  T("n",2,"{A} hace guardia toda la noche en {Z} para que {B} pueda dormir.","{A} keeps watch all night in {Z} so {B} can sleep.",{side:[[0,1]],fx:(X,a,b)=>X.add(b,a,15)}),

  // ---- mordidos ----
  T("dn",2,"{A} descubre que {B} esconde una mordedura.","{A} finds out {B} is hiding a bite.",{w:4,req:(X,a,b)=>X.bitten(b),fx:(X,a,b)=>X.add(a,b,-10)}),
  T("dn",2,"{B} le pide a {A} que no deje que se convierta.","{B} asks {A} not to let {B:them} turn.",{w:4,req:(X,a,b)=>X.bitten(b)&&X.avg(a,b)>=20,fx:(X,a,b)=>X.both(a,b,15)}),
  T("dn",1,"{A} mira la mordedura de su brazo y se aleja del grupo para no ponerlos en peligro.","{A} looks at the bite on {A:their} arm and walks away from the group so as not to endanger them.",{w:3,req:(X,a)=>X.bitten(a)}),
  T("dn",1,"{A} intenta bajar la fiebre de la mordedura con antibióticos. No funciona.","{A} tries to bring down the bite fever with antibiotics. It doesn't work.",{w:2,need:"poison",use:true,req:(X,a)=>X.bitten(a)}),

  // ---- supervivientes contra supervivientes ----
  T("dn",2,"{A} y {B} se encuentran en {Z} con las armas en alto. Al final se dan la mano.","{A} and {B} meet in {Z}, weapons raised. In the end they shake hands.",{w:1.5,req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>X.both(a,b,15)}),
  T("dn",2,"{A} le pregunta a {B} las tres preguntas: cuántos caminantes ha matado, cuántas personas y por qué.","{A} asks {B} the three questions: how many walkers, how many people, and why.",{w:1.5,req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>X.add(a,b,10)}),
  T("dn",2,"{A} roba el coche de {B} en {Z} y le deja a pie.","{A} steals {B}'s car in {Z} and leaves {B:them} on foot.",{req:(X,a,b)=>!X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-40)}),
  T("dn",2,"{A} exige a {B} la mitad de sus suministros \"por protección\".","{A} demands half of {B}'s supplies \"for protection\".",{req:(X,a,b)=>!X.sameSide(a,b)&&b.inv.length>1,fx:(X,a,b)=>{for(const it of b.inv.slice(0,2))X.take(b,a,it);X.add(b,a,-45)}}),
  T("dn",2,"{A} pone una señal en {Z} prometiendo refugio. Es una trampa, y {B} cae en ella.","{A} puts up a sign in {Z} promising sanctuary. It's a trap, and {B} falls for it.",{k:[1],by:[0],req:(X,a,b)=>!X.sameSide(a,b)}),
  T("dn",2,"{A} dispara a {B} en la cabeza antes de que pueda reaccionar.","{A} shoots {B} in the head before {B:they} can react.",{k:[1],by:[0],noRise:true}),
  T("dn",2,"{A} mata a {B} con el bate y se asegura de que no vuelva a levantarse.","{A} kills {B} with a bat and makes sure {B:they} won't get back up.",{k:[1],by:[0],noRise:true,w:0.8}),
  T("dn",2,"{A} hiere a {B} y le deja atad{B:o} en {Z}. Los caminantes harán el resto.","{A} wounds {B} and leaves {B:them} tied up in {Z}. The walkers will do the rest.",{k:[1],by:[0],w:0.7}),
  T("dn",3,"{A} y {B} emboscan a {C} en la carretera.","{A} and {B} ambush {C} on the road.",{k:[2],by:[0,1],side:[[0,1]],bio:["desert"]}),
  T("dn",2,"{A} reta a {B} a una pelea a muerte en {Z} delante de todos.","{A} challenges {B} to a fight to the death in {Z} in front of everyone.",{k:[1],by:[0],req:(X,a,b)=>X.crowd(a)>=3}),
  T("dn",1,"{A} se proclama líder de {Z} y pone sus normas.","{A} declares {A:themselves} leader of {Z} and sets the rules.",{xp:[0],req:(X,a)=>X.crowd(a)>=2}),
  T("dn",2,"{A} castiga a {B} delante del resto para que nadie más le desobedezca.","{A} punishes {B} in front of the others so no one else disobeys.",{wound:[1],hurt:true,req:(X,a,b)=>X.crowd(a)>=3,fx:(X,a,b)=>X.add(b,a,-50)}),

  // ---- comunidades, bases y suministros ----
  T("dn",2,"{A} y {B} limpian {Z} de caminantes y deciden quedarse: es un buen sitio.","{A} and {B} clear {Z} of walkers and decide to stay: it's a good place.",{kind:"base",w:2,req:(X,a,b)=>X.map&&X.sameSide(a,b)&&!X.hasBase(a),fx:(X,a,b)=>{X.killWalkers(a,5);X.buildBase([a,b])}}),
  T("dn",1,"{A} levanta una valla alrededor de su refugio en {Z}.","{A} puts up a fence around {A:their} shelter in {Z}.",{w:2,xp:[0],req:(X,a)=>X.hasBase(a)}),
  T("dn",2,"{A} y {B} plantan un huerto en el refugio de {Z}. Empieza a parecer un hogar.","{A} and {B} plant a garden at the shelter in {Z}. It's starting to feel like home.",{req:(X,a,b)=>X.hasBase(a)&&X.sameSide(a,b),get:["food","food"],fx:(X,a,b)=>X.both(a,b,12)}),
  T("dn",1,"La valla del refugio de {Z} cede por el peso de los caminantes. {A} tiene que huir.","The fence at the shelter in {Z} gives way under the walkers' weight. {A} has to flee.",{w:1.5,req:(X,a)=>X.hasBase(a)&&X.walkers(a)>1,fx:(X,a)=>X.razeBase(a,a),kind:"raid"}),
  T("dn",2,"{A} lleva una horda de caminantes hasta el refugio de {B} en {Z}.","{A} leads a horde of walkers to {B}'s shelter in {Z}.",{kind:"raid",w:2,req:(X,a,b)=>X.enemyBase(a,b),fx:(X,a,b)=>{X.razeBase(a,b);X.spawnWalkers(a,4)}}),
  T("dn",1,"{A} encuentra un supermercado sin saquear en {Z}.","{A} finds an unlooted supermarket in {Z}.",{w:1.2,bio:URBAN,get:["food","food","water","water"]}),
  T("dn",1,"{A} vacía el botiquín de una ambulancia abandonada en {Z}.","{A} empties the medical kit of an abandoned ambulance in {Z}.",{bio:[...URBAN,"desert"],get:"medkit"}),
  T("dn",1,"{A} encuentra la armería de la comisaría intacta.","{A} finds the police station armory intact.",{bio:URBAN,get:["bow","explosives","shield"],w:0.6}),
  T("dn",1,"{A} sifona gasolina de un coche abandonado en {Z}.","{A} siphons gas from an abandoned car in {Z}.",{bio:["desert"]}),
  T("dn",2,"{A} y {B} encuentran un autobús en {Z} y escapan en él de la horda.","{A} and {B} find a bus in {Z} and escape the horde in it.",{bio:["desert",...URBAN],side:[[0,1]],fx:(X,a,b)=>X.both(a,b,12)}),
  T("dn",1,"{A} recorre los túneles de {Z} a oscuras con la linterna.","{A} makes {A:their} way through the tunnels of {Z} in the dark with the flashlight.",{bio:["caves"],need:"torch",xp:[0]}),
  T("dn",1,"Los túneles de {Z} están llenos de caminantes. {A} no sale.","The tunnels of {Z} are full of walkers. {A} doesn't make it out.",{bio:["caves"],k:[0],w:0.6,kind:"eaten"}),
  T("dn",1,"{A} encuentra un pozo limpio en la granja de {Z}.","{A} finds a clean well at the farm in {Z}.",{bio:["meadow"],get:["water","water"],drink:[0]}),
  T("dn",1,"{A} encuentra un granero lleno de caminantes en {Z} y lo cierra con candado.","{A} finds a barn full of walkers in {Z} and padlocks it shut.",{bio:["meadow"],fx:(X,a)=>X.spawnWalkers(a,2)}),
  T("dn",1,"{A} caza un ciervo en {Z}. Hoy se come caliente.","{A} hunts a deer in {Z}. Hot food tonight.",{bio:["forest"],get:"food",eat:[0]}),
  T("dn",1,"{A} sube a la antena de {Z} y escucha una emisión de radio: hay un refugio seguro.","{A} climbs the tower in {Z} and hears a radio broadcast: there's a safe zone.",{bio:["mountain"],xp:[0]}),

  // ---- la ciudad ----
  T("dn",1,"{A} sube a la azotea de un edificio de {Z} y retira la escalera.","{A} climbs onto a rooftop in {Z} and pulls up the ladder.",{bio:["city"],xp:[0]}),
  T("dn",2,"{A} y {B} cruzan de azotea en azotea por encima de los caminantes de {Z}.","{A} and {B} cross from rooftop to rooftop above the walkers of {Z}.",{bio:["city"],side:[[0,1]],fx:(X,a,b)=>X.both(a,b,10)}),
  T("dn",1,"{A} registra los pisos de {Z} uno por uno. Llena la mochila.","{A} searches the flats in {Z} one by one. The backpack is full.",{bio:URBAN,get:["food","water","medkit"]}),
  T("dn",1,"{A} abre una puerta en {Z} y una familia entera de caminantes sale a por él.","{A} opens a door in {Z} and a whole family of walkers comes out.",{bio:URBAN,fx:(X,a)=>X.spawnWalkers(a,3)}),
  T("dn",1,"{A} encuentra el hospital de {Z} y vacía la farmacia.","{A} finds the hospital in {Z} and empties the pharmacy.",{bio:["city"],get:["medkit","medkit","poison"],w:0.8}),
  T("dn",1,"Los pasillos del hospital de {Z} están llenos de caminantes. {A} no encuentra la salida.","The hospital corridors in {Z} are full of walkers. {A} can't find the way out.",{bio:["city"],k:[0],w:0.5,kind:"eaten"}),
  T("dn",2,"{A} y {B} se atrincheran en el centro comercial de {Z}: comida, ropa y puertas de cristal.","{A} and {B} barricade themselves in the mall in {Z}: food, clothes and glass doors.",{bio:["city"],kind:"base",req:(X,a,b)=>X.map&&X.sameSide(a,b)&&!X.hasBase(a),get:["food","water"],fx:(X,a,b)=>X.buildBase([a,b])}),
  T("dn",1,"Las puertas de cristal del centro comercial de {Z} revientan.","The glass doors of the mall in {Z} burst open.",{bio:["city"],req:(X,a)=>X.hasBase(a),fx:(X,a)=>{X.spawnWalkers(a,5);X.razeBase(a,a)},kind:"raid"}),
  T("dn",1,"{A} arranca un coche en {Z} y atropella a una fila de caminantes.","{A} hotwires a car in {Z} and mows down a line of walkers.",{bio:URBAN,req:W,xp:[0],fx:(X,a)=>X.killWalkers(a,3)}),
  T("dn",1,"{A} activa sin querer la alarma de un coche en {Z}. Media ciudad acude.","{A} accidentally sets off a car alarm in {Z}. Half the city shows up.",{bio:URBAN,kind:"comic",fx:(X,a)=>X.spawnWalkers(a,4)}),
  T("dn",1,"{A} se cuela en una tienda de deportes de {Z} y sale armad{A:o} hasta los dientes.","{A} sneaks into a sports store in {Z} and comes out armed to the teeth.",{bio:URBAN,get:["bow","axe","shield"],w:0.7}),
  T("dn",1,"{A} encuentra un piso con las ventanas tapiadas y la despensa llena en {Z}.","{A} finds a flat with boarded windows and a full pantry in {Z}.",{bio:["suburb"],get:["food","food","water"]}),
  T("dn",2,"{A} y {B} se esconden en un colegio de {Z}. Mejor no mirar en las aulas.","{A} and {B} hide in a school in {Z}. Better not look in the classrooms.",{bio:["suburb"],fx:(X,a,b)=>X.both(a,b,8)}),
  T("dn",1,"{A} usa el metro de {Z} para cruzar la ciudad bajo tierra.","{A} uses the subway in {Z} to cross the city underground.",{bio:["caves"],need:"torch"}),
  T("dn",2,"{A} y {B} ven desde un ático de {Z} cómo una horda inunda la avenida.","{A} and {B} watch from an attic in {Z} as a horde floods the avenue.",{bio:URBAN,fx:(X,a,b)=>X.both(a,b,10)}),
  T("dn",2,"{A} empuja a {B} por la ventana de un tercer piso en {Z}.","{A} pushes {B} out of a third-floor window in {Z}.",{bio:["city","suburb"],k:[1],by:[0],w:0.7}),
  T("dn",1,"{A} se queda atrapad{A:o} en un ascensor de {Z}. Los caminantes esperan abajo.","{A} gets stuck in an elevator in {Z}. The walkers wait below.",{bio:["city"],kind:"comic",w:0.6}),
  T("n",1,"Las luces de {Z} se apagan para siempre. {A} lo ve desde su ventana.","The lights of {Z} go out for good. {A} watches from a window.",{bio:URBAN}),

  // ---- comunidades de supervivientes ----
  T("dn",1,"{A} llega a las puertas de {Z}. Le dejan pasar tras desarmarle.","{A} reaches the gates of {Z}. They let {A:them} in after disarming {A:them}.",{w:2,req:(X,a)=>X.community(a),fx:(X,a)=>{for(const it of ["axe","bow","spear","knife"])X.use(a,it)}}),
  T("dn",1,"{A} cambia en {Z} unas granadas por comida para semanas.","{A} trades grenades for weeks of food in {Z}.",{w:1.5,req:(X,a)=>X.community(a),need:"explosives",use:true,get:["food","food","food","water","water"]}),
  T("dn",1,"{A} trabaja en el huerto de {Z} a cambio de medicinas.","{A} works in the garden of {Z} in exchange for medicine.",{w:2,req:(X,a)=>X.community(a),get:"medkit",eat:[0],drink:[0]}),
  T("dn",2,"El médico de {Z} cura a {A}. {B} hace guardia en la puerta.","The doctor in {Z} treats {A}. {B} keeps watch at the door.",{w:2,heal:[0],req:(X,a,b)=>X.community(a)&&X.wounded(a)&&X.sameSide(a,b)}),
  T("dn",1,"Los líderes de {Z} expulsan a {A} por romper las normas.","The leaders of {Z} cast {A} out for breaking the rules.",{w:1,req:(X,a)=>X.community(a)&&(X.has(a,"aggressive")||X.has(a,"treacherous"))}),
  T("dn",2,"{A} y {B} se enamoran en {Z}, entre muros y huertos. Por un momento parece una vida normal.","{A} and {B} fall in love in {Z}, among walls and gardens. For a moment it feels like a normal life.",{w:1,req:(X,a,b)=>X.community(a)&&X.compat(a,b)&&X.single(a)&&X.single(b)&&X.avg(a,b)>=30,fx:(X,a,b)=>{X.couple(a,b);X.mem(a,"love",{b});X.mem(b,"love",{b:a})},kind:"love"}),
  T("dn",2,"{A} roba en el almacén de {Z} y culpa a {B}.","{A} steals from the storehouse in {Z} and blames {B}.",{w:1,req:(X,a,b)=>X.community(a)&&!X.sameSide(a,b),get:["food","medkit"],fx:(X,a,b)=>X.add(b,a,-40)}),
  T("dn",2,"{A} desafía al líder de {Z}… y {B} le apuñala por la espalda antes de que termine.","{A} challenges the leader of {Z}… and {B} stabs {A:them} in the back before {A:they} finishes.",{w:0.6,k:[0],by:[1],req:(X,a,b)=>X.community(a)&&!X.sameSide(a,b)}),
  T("dn",1,"{A} da un discurso en {Z} sobre reconstruir el mundo. Algunos lloran.","{A} gives a speech in {Z} about rebuilding the world. Some people cry.",{req:(X,a)=>X.community(a)&&X.crowd(a)>=2,xp:[0]}),

  // ---- cadáveres, mordidas e inmunes ----
  T("dn",1,"{A} quema los cadáveres de {Z} antes de que se levanten.","{A} burns the bodies in {Z} before they rise.",{w:5,req:(X,a)=>X.corpsesHere(a),xp:[0],fx:(X,a)=>X.burnCorpses(a)}),
  T("dn",2,"{A} y {B} entierran a los suyos en {Z} y les clavan una estaca para que descansen.","{A} and {B} bury their own in {Z} and drive a stake through them so they rest.",{w:4,req:(X,a,b)=>X.corpsesHere(a)&&X.sameSide(a,b),fx:(X,a,b)=>{X.burnCorpses(a);X.both(a,b,12)}}),
  T("dn",1,"Un caminante muerde a {A}… y no pasa nada. La fiebre nunca llega.","A walker bites {A}… and nothing happens. The fever never comes.",{w:0.8,req:(X,a)=>X.immune(a)&&W(X,a),xp:[0]}),
  T("dn",2,"{A} protege a {B} con su vida: puede que su sangre sea la cura.","{A} protects {B} with {A:their} life: {B:their} blood might be the cure.",{w:2,req:(X,a,b)=>X.immune(b)&&X.avg(a,b)>-10,fx:(X,a,b)=>X.add(b,a,25)}),
  T("dn",2,"{A} entrega a {B}, que es inmune, a unos desconocidos que prometen una cura.","{A} hands {B}, who is immune, over to strangers who promise a cure.",{w:0.6,k:[1],by:[0],req:(X,a,b)=>X.immune(b)&&!X.sameSide(a,b),noRise:true}),

  // ---- ruido, hordas y huidas ----
  T("dn",1,"Un disparo de {A} retumba por {Z}. Llegan caminantes de todas partes.","{A}'s gunshot echoes through {Z}. Walkers come from everywhere.",{w:1.5,fx:(X,a)=>X.spawnWalkers(a,4)}),
  T("dn",2,"{A} desvía la horda de {Z} con el claxon de un camión para salvar a {B}.","{A} draws the horde away from {Z} with a truck horn to save {B}.",{w:1,req:(X,a,b)=>W(X,a)&&X.avg(a,b)>=20,xp:[0],fx:(X,a,b)=>{X.killWalkers(a,5);X.add(b,a,30)}}),
  T("dn",2,"{A} se queda atrás para frenar a los caminantes de {Z} y que {B} escape.","{A} stays behind to hold off the walkers in {Z} so {B} can escape.",{w:0.8,k:[0],req:(X,a,b)=>W(X,a)&&X.avg(a,b)>=40,fx:(X,a,b)=>X.mem(b,"sacrificed",{b:a}),kind:"sacrifice"}),
  T("dn",3,"{A}, {B} y {C} encuentran una autocaravana en {Z}. Ahora tienen casa con ruedas.","{A}, {B} and {C} find an RV in {Z}. Now they have a home on wheels.",{w:0.8,side:true,bio:["desert",...URBAN],fx:(X,a,b,c)=>{X.both(a,b,10);X.both(a,c,10)}}),
  T("dn",1,"El coche de {A} se queda sin gasolina en mitad de {Z}. Rodeado.","{A}'s car runs out of gas in the middle of {Z}. Surrounded.",{w:0.6,bio:["desert"],req:W,k:[0],kind:"eaten"}),
  T("dn",2,"{A} encierra a {B} en un sótano de {Z} con un caminante.","{A} locks {B} in a basement in {Z} with a walker.",{w:0.6,k:[1],by:[0],req:(X,a,b)=>!X.sameSide(a,b)&&X.rel(a,b)<-30}),
  T("n",1,"{A} oye por la radio a alguien pidiendo ayuda. Nunca sabrá quién era.","{A} hears someone asking for help on the radio. {A:they}'ll never know who it was.",{}),
  T("n",2,"{A} y {B} se turnan para leer en voz alta un libro encontrado en {Z}.","{A} and {B} take turns reading aloud a book found in {Z}.",{w:1,req:(X,a,b)=>X.avg(a,b)>0,fx:(X,a,b)=>X.both(a,b,12)}),

  // ---- momentos humanos ----
  T("n",2,"{A} y {B} hablan de cómo era el mundo antes.","{A} and {B} talk about what the world was like before.",{w:1.5,req:(X,a,b)=>X.avg(a,b)>0,fx:(X,a,b)=>X.both(a,b,14)}),
  T("n",1,"{A} escribe en un cuaderno los nombres de todos los que ha perdido.","{A} writes the names of everyone {A:they}'s lost in a notebook.",{}),
  T("dn",1,"{A} encuentra un disco de música en {Z} y lo escucha a escondidas.","{A} finds a music record in {Z} and listens to it in secret.",{kind:"comic"}),
  T("dn",2,"{A} enseña a {B} a matar caminantes sin malgastar fuerzas.","{A} teaches {B} how to kill walkers without wasting energy.",{xp:[1],req:(X,a,b)=>X.avg(a,b)>10,fx:(X,a,b)=>X.add(b,a,12)}),
  T("dn",1,"{A} se niega a matar a un caminante que lleva un uniforme de colegio.","{A} can't bring {A:themselves} to kill a walker wearing a school uniform.",{}),
  T("dn",1,"{A} intenta \"curar\" a un caminante encerrándolo. No sale bien.","{A} tries to \"cure\" a walker by locking it up. It doesn't go well.",{wound:[0],kind:"comic"}),
  T("dn",1,"{A} intenta hacerse amigo de un caminante sin dientes en {Z}. Lo llama Pepe.","{A} tries to befriend a toothless walker in {Z}. Names it Pete.",{kind:"comic",w:0.6}),
  T("dn",1,"{A} prueba a esconderse en un contenedor. Hay un caminante dentro.","{A} tries hiding in a dumpster. There's a walker inside.",{k:[0],kind:"stupid",w:0.4}),
  T("dn",1,"{A} grita \"¿hay alguien?\" en {Z}. Contestan cuarenta caminantes.","{A} shouts \"anyone there?\" in {Z}. Forty walkers answer.",{kind:"stupid",w:0.5,fx:(X,a)=>X.spawnWalkers(a,4)}),
  T("dn",1,"{A} intenta saltar de un tejado a otro en {Z}. No llega.","{A} tries to jump from one roof to another in {Z}. Doesn't make it.",{k:[0],kind:"stupid",w:0.4,bio:URBAN}),

  // ---- finales sin retorno ----
  T("dn",2,"{A} remata a {B} y quema el cuerpo para que no vuelva.","{A} finishes {B} off and burns the body so it won't come back.",{k:[1],by:[0],noRise:true,w:0.6}),
  T("dn",1,"{A} cae en {Z} y nadie llega a tiempo de darle el golpe de gracia.","{A} falls in {Z} and no one gets there in time to finish the job.",{k:[0],w:0.6}),
  // ---- tanda nueva del apocalipsis ----
  T("dn",2,"{A} y {B} encuentran una casa con generador. Esa noche ven una película.","{A} and {B} find a house with a generator. That night they watch a movie.",{bio:URBAN,fx:(X,a,b)=>X.both(a,b,15)}),
  T("dn",1,"{A} encuentra un perro abandonado en {Z}. Ahora tiene compañía y un buen oído de guardia.","{A} finds an abandoned dog in {Z}. Now {A:they} has company and a good watchdog.",{xp:[0]}),
  T("dn",1,"El perro de {A} le avisa de un caminante justo a tiempo.","{A}'s dog warns {A:them} of a walker just in time.",{req:W,fx:(X,a)=>X.killWalkers(a,1)}),
  T("dn",2,"{A} encuentra a {B} encerrad{B:o} en un coche, sin agua, y le saca.","{A} finds {B} locked in a car with no water and pulls {B:them} out.",{fx:(X,a,b)=>{X.add(b,a,40);X.mem(b,"saved",{b:a})},drink:[1]}),
  T("dn",1,"{A} pinta en una pared de {Z}: \"Hay supervivientes. Vamos al norte\".","{A} paints on a wall in {Z}: \"Survivors here. Heading north\".",{}),
  T("dn",2,"{A} lee el mensaje de {B} en una pared y sigue sus pasos.","{A} reads {B}'s message on a wall and follows the trail.",{req:(X,a,b)=>X.avg(a,b)>-10,fx:(X,a,b)=>X.both(a,b,8)}),
  T("dn",1,"{A} construye una lanza atando un cuchillo a un palo de escoba.","{A} makes a spear by tying a knife to a broom handle.",{need:"knife",xp:[0]}),
  T("dn",1,"{A} encuentra una moto en {Z} y la pone en marcha a la primera.","{A} finds a motorbike in {Z} and gets it running first try.",{bio:["desert",...URBAN],xp:[0]}),
  T("dn",2,"{A} y {B} vacían una armería y se sienten invencibles. Durante un rato.","{A} and {B} clear out a gun shop and feel invincible. For a while.",{bio:URBAN,get:["bow","explosives"],side:[[0,1]]}),
  T("dn",2,"{A} encuentra a {B} hablando con la foto de su familia.","{A} finds {B} talking to a photo of {B:their} family.",{fx:(X,a,b)=>X.both(a,b,10)}),
  T("dn",1,"{A} recoge semillas en {Z}: si sobrevive, plantará.","{A} collects seeds in {Z}: if {A:they} survives, {A:they}'ll plant them.",{bio:["meadow"]}),
  T("dn",2,"{A} encuentra a {B} con una mordedura en el hombro. {B} dice que es un arañazo.","{A} finds {B} with a bite on the shoulder. {B} says it's a scratch.",{w:3,req:(X,a,b)=>X.bitten(b),fx:(X,a,b)=>X.add(a,b,-15)}),
  T("dn",2,"{A} le promete a {B}, que está mordid{B:o}, que cuidará de los suyos.","{A} promises {B}, who's been bitten, to look after {B:their} people.",{w:3,req:(X,a,b)=>X.bitten(b)&&X.avg(a,b)>=20,fx:(X,a,b)=>X.both(a,b,20)}),
  T("dn",3,"{A} vota a favor de expulsar a {B} del grupo. {C} vota en contra.","{A} votes to throw {B} out of the group. {C} votes against.",{w:1,req:(X,a,b,c)=>c&&X.sameSide(a,b)&&X.sameSide(a,c),fx:(X,a,b,c)=>{X.add(b,a,-35);X.add(b,c,20)}}),
  T("dn",2,"{A} y {B} discuten si dejar entrar a desconocidos al refugio. Gana {A}.","{A} and {B} argue over letting strangers into the shelter. {A} wins.",{req:(X,a,b)=>X.hasBase(a)&&X.sameSide(a,b),fx:(X,a,b)=>X.add(b,a,-8)}),
  T("dn",1,"Un caminante con uniforme de bombero lleva una radio encendida. {A} se la quita.","A walker in a firefighter uniform has a working radio. {A} takes it.",{req:W,xp:[0],fx:(X,a)=>X.killWalkers(a,1)}),
  T("dn",1,"{A} se esconde en un armario mientras los caminantes registran la casa.","{A} hides in a closet while the walkers shuffle through the house.",{req:W,bio:URBAN}),
  T("dn",2,"{A} roba la moto de {B} y le deja rodead{B:o} de caminantes.","{A} steals {B}'s motorbike and leaves {B:them} surrounded by walkers.",{k:[1],by:[0],w:0.5,req:(X,a,b)=>W(X,a)&&!X.sameSide(a,b)}),
  T("dn",1,"{A} cae por un agujero en el suelo de {Z}. Abajo hay caminantes.","{A} falls through a hole in the floor in {Z}. There are walkers below.",{k:[0],kind:"eaten",w:0.5,bio:URBAN}),
  T("n",1,"{A} no puede dormir: cada ruido parece un caminante.","{A} can't sleep: every noise sounds like a walker.",{}),
  T("n",2,"{A} y {B} se dan la mano bajo la manta mientras pasa la horda.","{A} and {B} hold hands under the blanket as the horde passes.",{req:(X,a,b)=>X.avg(a,b)>=20,fx:(X,a,b)=>X.both(a,b,18)}),
  // ---- más variedad en el apocalipsis ----
  T("dn",1,"{A} revisa casa por casa una calle entera de {Z}. Casi todas vacías.","{A} checks a whole street in {Z} house by house. Nearly all empty.",{bio:URBAN}),
  T("dn",1,"{A} encuentra un diario de alguien que no sobrevivió. Lo lee entero.","{A} finds the diary of someone who didn't make it. Reads it all.",{}),
  T("dn",1,"{A} afila su cuchillo en el bordillo de una acera.","{A} sharpens {A:their} knife on a curb.",{xp:[0]}),
  T("dn",1,"{A} encuentra una bici y recorre {Z} en silencio.","{A} finds a bike and rides through {Z} silently.",{bio:[...URBAN,"desert"]}),
  T("dn",1,"{A} encuentra ropa limpia en una tienda abandonada. Lujo.","{A} finds clean clothes in an abandoned store. Luxury.",{bio:URBAN}),
  T("dn",1,"{A} oye una música lejana y no sabe si es una trampa.","{A} hears distant music and can't tell if it's a trap.",{}),
  T("dn",1,"{A} tapia las ventanas de su escondite en {Z}.","{A} boards up the windows of {A:their} hideout in {Z}.",{xp:[0]}),
  T("dn",1,"{A} cuenta las balas que le quedan. No son muchas.","{A} counts the bullets {A:they} has left. Not many.",{}),
  T("dn",2,"{A} y {B} se reparten una lata de melocotones como si fuera un banquete.","{A} and {B} share a can of peaches like it's a feast.",{eat:[0,1],fx:(X,a,b)=>X.both(a,b,10)}),
  T("dn",2,"{A} y {B} se encuentran en {Z} y se apuntan sin disparar. Bajan las armas despacio.","{A} and {B} meet in {Z} and aim at each other without firing. They slowly lower their weapons.",{req:(X,a,b)=>!X.sameSide(a,b)}),
  T("dn",2,"{A} le enseña a {B} a moverse sin hacer ruido.","{A} teaches {B} to move without making a sound.",{xp:[1],fx:(X,a,b)=>X.add(b,a,10)}),
  T("dn",2,"{A} sorprende a {B} rebuscando en sus cosas.","{A} catches {B} going through {A:their} things.",{req:(X,a,b)=>!X.partners(a,b),fx:(X,a,b)=>X.add(a,b,-25)}),
  T("n",1,"{A} sueña con el día del brote y se despierta gritando.","{A} dreams about outbreak day and wakes up screaming.",{}),
  T("n",1,"{A} vigila la calle desde una ventana. Solo pasan caminantes.","{A} watches the street from a window. Only walkers go by.",{bio:URBAN}),
  T("n",2,"{A} y {B} juegan a las cartas a la luz de una vela.","{A} and {B} play cards by candlelight.",{fx:(X,a,b)=>X.both(a,b,8)})
];

const GLOBALS = [
  { id: "herd", w: 1.6, needPeople: true, t: L("Una manada enorme de caminantes atraviesa {Z}.", "A huge herd of walkers moves through {Z}."),
    fx: ({ here, kill, safe, spawnW, z }) => { spawnW(z, 6); here.forEach((p) => { if (!safe(p) && Math.random() < 0.3) kill(p); else if (!safe(p) && Math.random() < 0.4) p.wounds = Math.min(3, p.wounds + 1); }); } },
  { id: "fire", w: 0.9, needPeople: true, t: L("Un incendio arrasa {Z}: arden caminantes y refugios.", "A fire sweeps through {Z}: walkers and shelters burn."),
    fx: ({ here, safe, clearW, z, bases, raze }) => { clearW(z, 1); bases.filter((b) => b.alive && b.z === z && Math.random() < 0.5).forEach(raze); here.forEach((p) => { if (!safe(p) && Math.random() < 0.45) p.wounds = Math.min(3, p.wounds + 1); }); } },
  { id: "bomb", w: 0.6, t: L("Un avión militar bombardea {Z}.", "A military plane bombs {Z}."),
    fx: ({ here, kill, safe, clearW, z, bases, raze }) => { clearW(z, 1); bases.filter((b) => b.alive && b.z === z).forEach(raze); here.forEach((p) => { if (!safe(p) && Math.random() < 0.5) kill(p); }); } },
  { id: "heli", w: 1.2, t: L("Un helicóptero deja caer suministros en {Z} y se marcha.", "A helicopter drops supplies in {Z} and flies off."),
    fx: ({ here, give, pick }) => here.forEach((p) => give(p, pick(["medkit", "food", "water", "bow", "axe", "shield", "explosives", "torch"]))) },
  { id: "radio", w: 0.8, all: true, t: L("Una emisión de radio anuncia una zona segura… que nadie sabe si existe.", "A radio broadcast announces a safe zone… that no one knows is real."),
    fx: ({ all }) => all.forEach((p) => { p.mood = Math.min(90, p.mood + 8); }) },
  { id: "rain", w: 0.9, all: true, t: L("Una tormenta de lluvia llena todos los depósitos de agua.", "A rainstorm fills every water tank."),
    fx: ({ all }) => all.forEach((p) => { p.thirst = 0; }) },
  { id: "night", w: 0.8, needPeople: true, t: L("Noche sin luna en {Z}: los caminantes salen de todas partes.", "Moonless night in {Z}: walkers come out of everywhere."),
    fx: ({ here, safe, spawnW, z }) => { spawnW(z, 4); here.forEach((p) => { if (!safe(p) && Math.random() < 0.35) p.wounds = Math.min(3, p.wounds + 1); }); } },
  { id: "swarm", w: 0.8, needPeople: true, t: L("Cientos de caminantes salen del metro y llenan {Z}.", "Hundreds of walkers pour out of the subway and fill {Z}."),
    fx: ({ spawnW, z }) => spawnW(z, 8) }
];

export const zombis = {
  id: "zombis",
  T: [...reused, ...OWN],
  items: Z_ITEMS,
  pack: ["water", "food", "knife", "medkit", "torch", "bow", "rope", "binoculars"],
  map: true,
  noStorm: true, // el cierre del mapa solo existe en la Arena; aquí aprietan los caminantes
  zombies: true,
  genMap: (n) => { const cells = n <= 10 ? 12 : n <= 24 ? 20 : 35; return genMap(n, NAMES, { weights: WEIGHTS, first: "city", communities: Math.max(1, Math.round(cells / 11)), commNames: COMM_NAMES }); },
  biomes: BIOMES,
  globals: GLOBALS,
  teams: true,
  survival: true,
  minGroups: 2,
  ramp: 0.03,
  sizes: [1, 2, 3, 4, 5],
  defSize: 3,
  color: "#7fbf4a",
  name: L("Apocalipsis Zombi", "Zombie Apocalypse"),
  desc: L("Grupos de supervivientes en un mundo de caminantes. Quien muere puede levantarse; una mordedura acaba contigo si nadie amputa a tiempo.", "Survivor groups in a world of walkers. The dead may rise; a bite will finish you unless someone amputates in time."),
  sizeLabel: L("Por grupo", "Per group"),
  groupName: (g) => L(`Grupo ${g + 1}`, `Group ${g + 1}`),
  phases(r) {
    if (r === 1) return [
      { id: "l", l: 0.08, t: L("El brote", "The Outbreak") },
      { id: "n", l: 0.1, t: L("Noche 1", "Night 1"), recap: true }
    ];
    return [
      { id: "d", l: 0.18, t: L(`Día ${r}`, `Day ${r}`) },
      { id: "n", l: 0.15, t: L(`Noche ${r}`, `Night ${r}`), recap: true }
    ];
  },
  travelText: {
    solo: L("{A} se mueve con cuidado hasta {Z}.", "{A} carefully makes {A:their} way to {Z}."),
    group: L("{A} y su grupo se trasladan a {Z}.", "{A} and {A:their} group move to {Z}."),
    flee: L("{A} huye de los caminantes hacia {Z}.", "{A} flees the walkers towards {Z}.")
  },
  autoBase: {
    solo: [L("{A} se atrinchera en {Z} y monta un refugio.", "{A} holes up in {Z} and sets up a shelter."), L("{A} encuentra en {Z} un sitio que se puede defender y se queda.", "{A} finds a defensible spot in {Z} and stays.")],
    group: [L("{A} y su grupo limpian {Z} y lo convierten en su refugio.", "{A} and {A:their} group clear {Z} and make it their shelter."), L("{A} y los suyos levantan barricadas en {Z}: ya tienen un hogar.", "{A} and {A:their} people put up barricades in {Z}: now they have a home."), L("El grupo de {A} decide quedarse en {Z} y lo fortifica.", "{A}'s group decides to stay in {Z} and fortifies it.")]
  },
  baseShelter: L("{A} aguanta lo peor tras las vallas del refugio de {Z}.", "{A} rides out the worst behind the shelter fences in {Z}."),
  baseSafe: [L("El peligro ronda {Z}, pero {A} está a salvo en su refugio.", "Danger prowls {Z}, but {A} is safe in {A:their} shelter."), L("{A} se encierra en el refugio de {Z} hasta que pasa el peligro.", "{A} locks {A:themselves} in the shelter in {Z} until the danger passes.")],
  surv: {
    stormHurt: L("La gran horda alcanza a {A}, que consigue zafarse malherid{A:o}.", "The great horde catches {A}, who breaks free badly hurt."),
    stormDie: L("La gran horda engulle a {A}.", "The great horde swallows {A}.")
  },
  storm: {
    lbl: L("La gran horda", "The great horde"),
    inStorm: L("bajo la horda", "under the horde"),
    brief: (n) => (n <= 1 ? L("La gran horda lo cubre casi todo: queda un solo sitio sin caminantes.", "The great horde covers almost everything: a single place is free of walkers.") : L(`La gran horda avanza: quedan ${n} zonas sin ella.`, `The great horde advances: ${n} zones are still clear of it.`))
  },
  zText: {
    rise: L("El cadáver de {X} se levanta en {Z}: un caminante más.", "{X}'s body rises in {Z}: one more walker."),
    riseSeen: L("{A} ve cómo el cadáver de {X} se levanta en {Z}. Ya no es {X}.", "{A} watches {X}'s body rise in {Z}. It's not {X} anymore."),
    mercy: L("{A} le da el golpe de gracia al cadáver de {X} para que no se levante.", "{A} puts {X}'s body down so it won't rise."),
    fever: L("A {A} le sube la fiebre. La mordedura se ha puesto negra.", "{A}'s fever is rising. The bite has turned black."),
    amputate: L("{A} le amputa el brazo a {B} antes de que la infección se extienda. {B} sobrevive.", "{A} amputates {B}'s arm before the infection spreads. {B} survives."),
    mercyAlive: L("{A} no deja que {B} se convierta. Le da el golpe de gracia con lágrimas en los ojos.", "{A} won't let {B} turn. {A:they} delivers the final blow in tears."),
    turn: L("{A} sucumbe a la mordedura… y se levanta convertid{A:o} en caminante.", "{A} succumbs to the bite… and rises as a walker."),
    baseHold: [L("Los caminantes golpean las vallas del refugio de {A} en {Z}, pero aguantan.", "Walkers pound the fences of {A}'s shelter in {Z}, but they hold."), L("{A} remata desde la valla a los caminantes que rodean el refugio de {Z}.", "{A} finishes off the walkers surrounding the shelter in {Z} from behind the fence."), L("Un grupo de caminantes empuja la puerta del refugio de {A}. La barricada resiste.", "A pack of walkers pushes on {A}'s shelter door. The barricade holds.")],
    facesFriend: L("{A} se encuentra con lo que queda de {X} en {Z} y tiene que acabar con ello.", "{A} comes face to face with what's left of {X} in {Z} and has to put it down."),
    killOne: [L("Un caminante sorprende a {A} en {Z}, pero {A} acaba con él.", "A walker surprises {A} in {Z}, but {A} puts it down."), L("{A} clava el cuchillo en la cabeza de un caminante sin pestañear.", "{A} drives a knife into a walker's head without blinking."), L("Un caminante sale de detrás de un coche; {A} lo derriba de un golpe.", "A walker lurches from behind a car; {A} drops it with one blow."), L("{A} oye el gemido a tiempo y acaba con el caminante antes de que se acerque.", "{A} hears the moan in time and puts the walker down before it gets close.")],
    killMany: L("{A} se abre paso entre varios caminantes en {Z}.", "{A} fights through several walkers in {Z}."),
    saved: L("{A} abate al caminante que estaba a punto de morder a {B}.", "{A} takes down the walker that was about to bite {B}."),
    bitten: L("Un caminante muerde a {A} en {Z}.", "A walker bites {A} in {Z}."),
    eaten: L("Los caminantes de {Z} devoran a {A}.", "The walkers in {Z} devour {A}."),
    immune: L("{A} supera la fiebre de la mordedura. Nadie lo entiende: ¿es inmune?", "{A} survives the bite fever. No one understands it: is {A:they} immune?"),
    commHold: L("Los vigías de {Z} abaten a los caminantes que perseguían a {A}.", "The lookouts of {Z} take down the walkers chasing {A}.")
  },
  ruptureText: L("Sin nadie más ahí fuera, {A} rompe el trato entre {hA} y {hB}.", "With no one else left out there, {A} breaks the deal between {hA} and {hB}."),
  recap: L("Los que no volverán", "Those who won't come back"),
  win: L("{A} sobrevive al apocalipsis", "{A} survives the apocalypse"),
  winSub: L("Último ser humano en pie.", "The last human standing."),
  winTeam: L("{hA} sobrevive al apocalipsis", "{hA} survives the apocalypse"),
  winTeamSub: L("{A} ha mantenido al grupo con vida.", "{A} kept the group alive."),
  deathSfx: "cannon"
};

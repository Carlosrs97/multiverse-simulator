// La Arena — todos contra todos, con inventario y alianzas.
// Formato de plantilla: T(fases, nº actores, texto ES, texto EN, opciones)
//   k: índices que caen · by: índices que se apuntan la baja
//   get: objeto(s) que recibe {A} · need: objeto que {A} debe tener · use: lo gasta
//   al: "form" crea/une alianza · "break" {A} abandona su alianza
//   ally: todos los actores deben ser aliados · same: traición (aliados o mismo distrito)
//   steal: {A} se queda con lo de {B}
import { T, L } from "../engine.js";

export const ITEMS = {
  knife:  { es: "Cuchillo",   en: "Knife",   c: "#d7dde8" },
  spear:  { es: "Lanza",      en: "Spear",   c: "#e0b070" },
  bow:    { es: "Arco",       en: "Bow",     c: "#c98b4a" },
  medkit: { es: "Botiquín",   en: "Med kit", c: "#ff5d6c" },
  water:  { es: "Cantimplora",en: "Canteen", c: "#4fb0ff" },
  food:   { es: "Comida",     en: "Food",    c: "#7ed46b" },
  rope:   { es: "Cuerda",     en: "Rope",    c: "#d9c08b" }
};
const PACK = ["water", "food", "rope", "medkit"];

const EVENTS = [
  // ---- Baño de sangre ----
  T("b",1,"{A} agarra una mochila y sale corriendo de la Cornucopia.","{A} grabs a backpack and sprints away from the Cornucopia.",{get:"pack"}),
  T("b",2,"{A} le arrebata un arco a {B} tras un forcejeo.","{A} rips a bow out of {B}'s hands after a struggle.",{get:"bow"}),
  T("b",1,"{A} se esconde en la hierba alta hasta que pasa lo peor.","{A} hides in the tall grass until the worst is over."),
  T("b",1,"{A} encuentra un cuchillo y una cantimplora entre los cajones.","{A} finds a knife and a canteen among the crates.",{get:["knife","water"]}),
  T("b",1,"{A} coge una lanza de lo alto del montón.","{A} pulls a spear from the top of the pile.",{get:"spear"}),
  T("bd",1,"{A} corre hacia el bosque sin mirar atrás.","{A} runs for the woods without looking back."),
  T("b",2,"{A} y {B} cruzan una mirada y deciden no atacarse.","{A} and {B} lock eyes and decide not to fight.",{al:"form"}),
  T("b",2,"{A} atraviesa a {B} con una lanza en plena carrera.","{A} runs {B} through with a spear mid-sprint.",{k:[1],by:[0],need:"spear"}),
  T("b",1,"{A} salta de la plataforma antes de tiempo.","{A} steps off the platform too early.",{k:[0]}),
  T("b",3,"{A} y {B} se lanzan a por {C}, que no tiene ninguna opción.","{A} and {B} go after {C}, who never stands a chance.",{k:[2],by:[0,1]}),
  T("b",2,"{A} recibe un golpe de {B} y ya no se levanta.","{A} takes a hit from {B} and never gets up.",{k:[0],by:[1]}),
  T("bd",2,"{A} lanza un cuchillo a {B} y acierta.","{A} throws a knife at {B} and doesn't miss.",{k:[1],by:[0],need:"knife"}),
  // ---- Día / noche ----
  T("dn",1,"{A} busca agua y por fin encuentra un arroyo.","{A} searches for water and finally finds a stream.",{get:"water",drink:[0]}),
  T("d",1,"{A} caza un conejo con una trampa improvisada.","{A} catches a rabbit with a makeshift snare.",{eat:[0],get:"food", xp:[0]}),
  T("d",1,"{A} talla una lanza con una rama recta.","{A} carves a spear out of a straight branch.",{get:"spear", xp:[0]}),
  T("d",1,"{A} encuentra un botiquín escondido en una cueva.","{A} finds a med kit hidden in a cave.",{get:"medkit"}),
  T("d",1,"Un patrocinador le envía a {A} un paracaídas plateado.","A sponsor sends {A} a silver parachute.",{get:"pack"}),
  T("n",1,"{A} enciende una hoguera y reza para que nadie vea el humo.","{A} lights a fire and hopes nobody sees the smoke."),
  T("n",1,"{A} no consigue dormir pensando en casa.","{A} can't sleep, thinking about home."),
  T("dn",1,"{A} usa el botiquín para curarse una herida fea.","{A} uses the med kit to patch up a nasty wound.",{need:"medkit",use:true,needWound:true,heal:[0]}),
  T("n",1,"{A} duerme atad{A:o} a una rama alta con su cuerda.","{A} sleeps tied to a high branch with {A:their} rope.",{need:"rope"}),
  T("dn",1,"{A} se come su última ración y recupera fuerzas.","{A} eats {A:their} last ration and gets {A:their} strength back.",{need:"food",use:true,eat:[0]}),
  T("d",2,"{A} y {B} forman una alianza.","{A} and {B} form an alliance.",{al:"form"}),
  T("d",3,"{A}, {B} y {C} sellan una alianza al amanecer.","{A}, {B} and {C} seal an alliance at dawn.",{al:"form"}),
  T("n",2,"{A} y {B} se turnan para hacer guardia.","{A} and {B} take turns keeping watch.",{ally:true}),
  T("dn",2,"{A} comparte su comida con {B}.","{A} shares {A:their} food with {B}.",{ally:true,need:"food",use:true,eat:[0,1]}),
  T("d",2,"{A} y {B} planean su próximo movimiento junto al río.","{A} and {B} plan their next move by the river.",{ally:true}),
  T("n",1,"{A} abandona su alianza en mitad de la noche.","{A} slips away from {A:their} alliance in the night.",{al:"break"}),
  T("d",2,"{A} sigue el rastro de {B}, pero le pierde la pista junto al río.","{A} tracks {B} but loses the trail by the river."),
  T("n",1,"{A} mira al cielo y cuenta las caras de los caídos.","{A} looks at the sky and counts the faces of the fallen."),
  T("d",1,"{A} se hace una herida al trepar a un árbol.","{A} gets hurt climbing a tree.",{wound:[0]}),
  T("n",1,"{A} oye pasos y se queda inmóvil hasta el amanecer.","{A} hears footsteps and stays frozen until dawn."),
  T("d",2,"{A} roba las provisiones de {B} mientras se baña en el río.","{A} steals {B}'s supplies while {B} is bathing in the river.",{steal:true,req:(X,a,b)=>b.inv.length>0&&!X.sameSide(a,b)}),
  T("dn",1,"{A} practica en silencio con su cuchillo.","{A} quietly practices with {A:their} knife.",{need:"knife", xp:[0]}),
  T("d",2,"{A} prepara una trampa con su cuerda y {B} cae de lleno en ella.","{A} rigs a trap with {A:their} rope and {B} walks right into it.",{k:[1],by:[0],need:"rope",use:true}),
  T("d",1,"{A} come unas bayas venenosas. Error fatal.","{A} eats poisonous berries. A fatal mistake.",{k:[0]}),
  T("n",2,"{A} sorprende a {B} mientras duerme.","{A} catches {B} asleep.",{k:[1],by:[0]}),
  T("n",1,"{A} no sobrevive al frío de la noche.","{A} doesn't survive the freezing night.",{k:[0]}),
  T("dn",2,"{A} traiciona a {B} y le apuñala por la espalda.","{A} betrays {B} and stabs {B:them} in the back.",{k:[1],by:[0],same:true}),
  T("d",4,"{A}, {B} y {C} tienden una emboscada a {D}.","{A}, {B} and {C} ambush {D}.",{k:[3],by:[0,1,2]}),
  T("dn",2,"{A} y {B} luchan hasta el final. Solo {A} sale del bosque.","{A} and {B} fight to the end. Only {A} walks out of the woods.",{k:[1],by:[0]}),
  T("d",1,"{A} se ahoga intentando cruzar el río.","{A} drowns trying to cross the river.",{k:[0]}),
  T("n",3,"{A} prende fuego al campamento de {B} y {C}.","{A} sets fire to {B} and {C}'s camp.",{k:[1,2],by:[0],side:[[1,2]]}),
  T("d",2,"{A} dispara una flecha a {B} desde lo alto de un árbol.","{A} shoots {B} with an arrow from high in a tree.",{k:[1],by:[0],need:"bow"}),
  T("dn",2,"{A} hiere a {B} con su lanza, pero {B} escapa.","{A} wounds {B} with a spear, but {B} gets away.",{need:"spear",hurt:true,wound:[1]}),
  T("d",2,"{A} falla un disparo contra {B} y delata su posición.","{A} misses a shot at {B} and gives away {A:their} position.",{need:"bow",hurt:true}),
  T("d",1,"{A} pasa el día afinando su puntería con piedras.","{A} spends the day sharpening {A:their} aim with stones.",{xp:[0]}),
  T("d",2,"{A} y {B} entrenan juntos en un claro.","{A} and {B} train together in a clearing.",{xp:[0,1],ally:true}),
  T("dn",1,"{A} construye un refugio que nadie encontraría.","{A} builds a shelter no one would ever find."),
  T("d",1,"{A} cae en un pozo, pero consigue salir trepando.","{A} falls into a pit but manages to climb out.",{xp:[0]}),
  T("n",1,"{A} canta en voz baja para no sentirse sol{A:o}.","{A} sings quietly so as not to feel alone."),
  T("d",2,"{A} espía al grupo de {B} desde los arbustos.","{A} spies on {B}'s group from the bushes.",{req:(X,a,b)=>X.inAlliance(b)&&!X.allied(a,b)}),
  T("d",1,"Un patrocinador le envía a {A} un cuchillo nuevo.","A sponsor sends {A} a brand-new knife.",{get:"knife"}),
  T("n",2,"{A} y {B} comparten una cueva sin dirigirse la palabra.","{A} and {B} share a cave without saying a word."),
  T("d",2,"{A} desarma a {B} y le perdona la vida.","{A} disarms {B} and spares {B:their} life.",{xp:[0],steal:true,req:(X,a,b)=>!X.sameSide(a,b)&&b.inv.some((i)=>["knife","spear","bow"].includes(i))}),
  T("dn",2,"{A} y {B} se cruzan, se miden y cada uno sigue su camino.","{A} and {B} cross paths, size each other up and go their separate ways."),
  T("n",3,"{A} vigila mientras {B} y {C} duermen.","{A} keeps watch while {B} and {C} sleep.",{ally:true}),
  T("e",1,"{A} encuentra el único camino seguro y sale más fuerte.","{A} finds the only safe path and comes out stronger.",{xp:[0]}),
  T("e",2,"{A} arrastra a {B} fuera de las llamas.","{A} drags {B} out of the flames.",{al:"form"}),
  T("d",2,"{A} reta a {B} a un duelo y gana.","{A} challenges {B} to a duel and wins.",{k:[1],by:[0]}),
  T("n",2,"{A} y {B} pelean en la oscuridad. Solo vuelve {A}.","{A} and {B} fight in the dark. Only {A} comes back.",{k:[1],by:[0]}),
  T("dn",1,"{A} cojea por culpa de su herida y se queda atrás.","{A} limps from {A:their} wound and falls behind.",{needWound:true}),
  T("n",1,"La herida de {A} se infecta. No pasa de esta noche.","{A}'s wound gets infected. {A} doesn't make it through the night.",{k:[0],needWound:true,w:2}),
  T("dn",2,"{A} le cura la herida a {B} con lo poco que tiene.","{A} patches up {B}'s wound with the little {A:they} can find.",{req:(X,a,b)=>X.wounded(b)&&X.sameSide(a,b),heal:[1],w:3}),
  T("d",2,"{A} encuentra a {B} herid{B:o} y no tiene piedad.","{A} finds {B} wounded and shows no mercy.",{k:[1],by:[0],req:(X,a,b)=>X.wounded(b)&&!X.sameSide(a,b),w:2}),
  T("d",2,"{A} encuentra a {B} herid{B:o} y le ayuda. Desde hoy van juntos.","{A} finds {B} wounded and helps {B:them}. From now on they stick together.",{al:"form",heal:[1],req:(X,a,b)=>X.wounded(b)&&!X.sameSide(a,b)}),
  T("n",3,"{A} ve dormir a {B} y {C} junto a su hoguera y decide no acercarse.","{A} watches {B} and {C} sleep by their fire and decides to keep away.",{side:[[1,2]]}),
  T("d",3,"{A} roba comida del campamento de {B} y {C} mientras están de caza.","{A} steals food from {B} and {C}'s camp while they're out hunting.",{side:[[1,2]],get:"food",eat:[0]}),
  T("dn",3,"{B} y {C} le tienden una trampa a {A}, que escapa con una herida.","{B} and {C} set a trap for {A}, who escapes with a wound.",{side:[[1,2]],wound:[0]}),
  T("d",1,"{A} encuentra un manantial escondido y bebe hasta hartarse.","{A} finds a hidden spring and drinks {A:their} fill.",{drink:[0],w:1.5}),
  T("d",1,"{A} recoge raíces comestibles. No es un banquete, pero sirve.","{A} gathers edible roots. Not a feast, but it'll do.",{eat:[0]}),
  T("dn",2,"{A} comparte su agua con {B}, que ya no podía más.","{A} shares {A:their} water with {B}, who was at the end of {B:their} rope.",{req:(X,a,b)=>a.inv.includes("water")&&b.thirst>=2&&X.rel(a,b)>-10,drink:[1],fx:(X,a,b)=>X.add(b,a,25),w:2}),
  T("d",1,"Un patrocinador le lanza a {A} agua y pan justo a tiempo.","A sponsor drops {A} water and bread just in time.",{req:(X,a)=>a.thirst>=2||a.hunger>=2,eat:[0],drink:[0],w:2}),
  T("n",1,"{A} lame el rocío de las hojas para engañar a la sed.","{A} licks dew off the leaves to cheat {A:their} thirst.",{req:(X,a)=>a.thirst>=2,fx:(X,a)=>{a.thirst=Math.max(0,a.thirst-1.5);}}),
  // ---- Distritos como equipos (solo con más de un tributo por distrito) ----
  T("dn",2,"{A} propone a {B} que {hA} y {hB} se cubran las espaldas. Trato hecho.","{A} suggests to {B} that {hA} and {hB} watch each other's backs. Deal.",
    {w:1.3,kind:"ally",req:(X,a,b)=>X.teams&&X.hs(a,b)==="none"&&X.rel(b,a)>-20,fx:(X,a,b)=>X.setHs(a,b,"ally")}),
  T("d",2,"{A} y {B} sellan un pacto: {hA} y {hB} no se atacarán.","{A} and {B} seal a pact: {hA} and {hB} won't attack each other.",
    {kind:"ally",req:(X,a,b)=>X.teams&&X.hs(a,b)==="none"&&X.avg(a,b)>-10,fx:(X,a,b)=>X.setHs(a,b,"ally")}),
  T("n",2,"{A} rompe el pacto con {hB} en mitad de la noche.","{A} breaks the pact with {hB} in the middle of the night.",
    {kind:"betray",req:(X,a,b)=>X.teams&&X.hs(a,b)==="ally"&&!X.has(a,"loyal")&&X.rel(a,b)<40,fx:(X,a,b)=>{X.setHs(a,b,"war");X.mem(b,"betrayed",{b:a});}}),
  T("dn",3,"{A} y {B} traman en voz baja cómo acabar con {C}.","{A} and {B} quietly plot how to take out {C}.",
    {w:1.5,kind:"plot",req:(X,a,b,c)=>X.teams&&c&&X.sameSide(a,b)&&!X.sameSide(a,c)&&!X.sameSide(b,c),fx:(X,a,b,c)=>{X.add(a,c,-45);X.add(b,c,-45);}}),
  T("dn",3,"{C} descubre que {A} y {B} traman algo contra {hC}.","{C} finds out that {A} and {B} are plotting against {hC}.",
    {kind:"war",req:(X,a,b,c)=>X.teams&&c&&X.sameSide(a,b)&&!X.sameSide(a,c)&&X.hs(a,c)!=="war",fx:(X,a,b,c)=>{X.setHs(c,a,"war");X.add(c,a,-35);X.add(c,b,-35);}}),
  T("d",2,"{A} jura que {hA} acabará con {hB}.","{A} swears that {hA} will wipe out {hB}.",
    {w:1.5,kind:"war",req:(X,a,b)=>X.teams&&X.hs(a,b)==="none",fx:(X,a,b)=>X.setHs(a,b,"war")}),
  T("d",2,"{A} y {B} firman una tregua entre {hA} y {hB}.","{A} and {B} agree a truce between {hA} and {hB}.",
    {kind:"peace",req:(X,a,b)=>X.teams&&X.hs(a,b)==="war"&&X.avg(a,b)>-45,fx:(X,a,b)=>X.setHs(a,b,"none")}),
  T("d",2,"{A} y {B} cazan juntos: el pacto entre {hA} y {hB} funciona.","{A} and {B} hunt together: the pact between {hA} and {hB} is working.",
    {req:(X,a,b)=>X.teams&&X.hs(a,b)==="ally",fx:(X,a,b)=>X.both(a,b,15),get:"food",eat:[0,1]}),
  T("dn",2,"{A} y {B} se juran que {hA} saldrá de aquí entero.","{A} and {B} swear that {hA} will get out of here together.",
    {req:(X,a,b)=>X.teams&&X.hs(a,b)==="same",fx:(X,a,b)=>X.both(a,b,20)}),
  T("d",2,"{A} y {B} discuten, pero siguen siendo equipo.","{A} and {B} argue, but they're still a team.",
    {req:(X,a,b)=>X.teams&&X.hs(a,b)==="same",fx:(X,a,b)=>X.both(a,b,-10)}),
  T("dn",3,"{A} y {B} cumplen su plan y acaban con {C}.","{A} and {B} carry out their plan and take down {C}.",
    {w:3,k:[2],by:[0,1],req:(X,a,b,c)=>X.teams&&c&&X.sameSide(a,b)&&!X.sameSide(a,c)&&X.rel(a,c)<=-30}),
  T("d",3,"{A} y {B} rodean a {C}: {hA} se cobra una pieza.","{A} and {B} corner {C}: {hA} claims a victim.",
    {w:2,k:[2],by:[0,1],side:[[0,1]],req:(X,a,b,c)=>X.teams&&c&&X.hs(a,b)==="same"&&!X.sameSide(a,c)}),
  // ---- La arena ataca ----
  T("e",1,"{A} corre más que el fuego y se salva por poco.","{A} outruns the fire and barely survives.",{xp:[0]}),
  T("e",1,"{A} sube a una roca justo a tiempo.","{A} climbs onto a rock just in time.",{xp:[0]}),
  T("e",2,"{A} ayuda a {B} a escapar de la niebla.","{A} helps {B} escape the fog.",{al:"form"}),
  T("e",1,"{A} trepa por su cuerda y se salva de la riada.","{A} climbs {A:their} rope and escapes the flood.",{need:"rope", xp:[0]}),
  T("e",1,"La niebla venenosa alcanza a {A}.","The poison fog catches {A}.",{k:[0]}),
  T("e",1,"Una manada de bestias mutantes acorrala a {A}.","A pack of mutant beasts corners {A}.",{k:[0]}),
  T("e",2,"{A} empuja a {B} a la riada para salvarse.","{A} shoves {B} into the flood to save {A:themselves}.",{k:[1],by:[0]}),
  T("e",1,"Un árbol en llamas cae sobre {A}.","A burning tree falls on {A}.",{k:[0]}),
  T("e",2,"{A} y {B} no llegan a tiempo a terreno alto.","{A} and {B} don't reach high ground in time.",{k:[0,1]}),
  // ---- El banquete ----
  T("f",1,"{A} se arriesga y consigue su mochila del banquete.","{A} takes the risk and grabs {A:their} bag from the feast.",{get:["medkit","food"],eat:[0]}),
  T("f",1,"{A} decide que el banquete es una trampa y no va.","{A} decides the feast is a trap and stays away."),
  T("f",2,"{A} espera junto al banquete y acaba con {B} cuando llega.","{A} waits by the feast and takes out {B} on arrival.",{k:[1],by:[0]}),
  T("f",2,"{A} y {B} se matan entre sí por la misma mochila.","{A} and {B} kill each other over the same bag.",{k:[0,1]})
];

export const arena = {
  id: "arena",
  T: EVENTS,
  items: ITEMS,
  pack: PACK,
  ramp: 0.03,
  teams: true,
  survival: true,
  minGroups: 2,
  sizes: [1, 2, 3, 4],
  defSize: 2,
  color: "#ff5a2c",
  name: L("La Arena", "The Arena"),
  desc: L("Inventario, alianzas y distritos que juegan en equipo: pactos y tramas hasta que solo quede uno.", "Gear, alliances and districts playing as teams: pacts and plots until only one is left."),
  sizeLabel: L("Tributos por distrito (equipo)", "Tributes per district (team)"),
  groupName: (g) => L(`Distrito ${g + 1}`, `District ${g + 1}`),
  phases(r) {
    if (r === 1) return [
      { id: "b", l: 0.36, t: L("El baño de sangre", "The Bloodbath") },
      { id: "n", l: 0.12, t: L("Noche 1", "Night 1"), recap: true }
    ];
    const out = [r === 4
      ? { id: "f", l: 0.5, t: L("El banquete", "The Feast") }
      : { id: "d", l: 0.2, t: L(`Día ${r}`, `Day ${r}`) }];
    if (r % 3 === 0) out.push({ id: "e", l: 0.45, t: L("La arena se vuelve contra todos", "The arena turns on everyone") });
    out.push({ id: "n", l: 0.16, t: L(`Noche ${r}`, `Night ${r}`), recap: true });
    return out;
  },
  recap: L("Cañonazos de la noche", "Tonight's cannon shots"),
  win: L("{A} gana los Juegos", "{A} wins the Games"),
  winTeam: L("{hA} gana los Juegos", "{hA} wins the Games"),
  winTeamSub: L("{A} ha sido su gran figura.", "{A} was their standout."),
  ruptureText: L("Sin nadie más a quien temer, {A} rompe el pacto entre {hA} y {hB}.", "With no one left to fear, {A} breaks the pact between {hA} and {hB}."),
  winSub: L("Último superviviente de la Arena.", "Last survivor of the Arena."),
  deathSfx: "cannon"
};

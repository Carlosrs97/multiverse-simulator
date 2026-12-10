// Más eventos para que ninguna partida se parezca a otra.
// COMMON vale para La Arena, el mapa y el apocalipsis zombi (texto sin nada propio de un solo modo).
// COURT es para la Guerra de Casas.
// kind:"rare" = suceso insólito (muy poco probable, w bajo); "comic" = momento cómico; "stupid" = muerte absurda.
import { T } from "../engine.js";

const friends = (X, a, b) => X.avg(a, b) > 15;
const rivals = (X, a, b) => !X.sameSide(a, b);

export const COMMON = [
  // ---- sucesos insólitos ----
  T("d",1,"Cae del cielo una mochila con un paracaídas roto. Dentro, justo lo que {A} necesitaba.","A backpack with a torn parachute falls from the sky. Inside: exactly what {A} needed.",{get:["pack","pack"],kind:"rare",w:0.15}),
  T("d",1,"{A} encuentra un perro callejero que decide seguirle a todas partes. Le avisa de los peligros.","{A} finds a stray dog that decides to follow {A:them} everywhere. It warns {A:them} of danger.",{xp:[0],kind:"rare",w:0.2}),
  T("d",1,"Un eclipse oscurece el cielo a mediodía. {A} lo aprovecha para moverse sin que nadie le vea.","An eclipse darkens the sky at noon. {A} uses it to move unseen.",{xp:[0],kind:"rare",w:0.15}),
  T("n",1,"{A} ve unas luces extrañas flotando sobre los árboles. Al amanecer no queda ni rastro.","{A} sees strange lights floating above the trees. By dawn there's no trace.",{kind:"rare",w:0.15}),
  T("d",1,"Un enjambre de luciérnagas guía a {A} hasta un manantial escondido.","A swarm of fireflies leads {A} to a hidden spring.",{drink:[0],get:"water",kind:"rare",w:0.15}),
  T("d",1,"{A} encuentra un cofre enterrado con monedas antiguas. No sirven de nada, pero brillan.","{A} digs up a chest of ancient coins. Useless, but shiny.",{kind:"rare",w:0.2}),
  T("d",1,"Un meteorito cae a pocos metros de {A}. Sobrevive de milagro.","A meteorite lands a few meters from {A}. {A:they} survives by a miracle.",{kind:"rare",w:0.08}),
  T("d",1,"Un meteorito cae justo encima de {A}. Hay cosas contra las que no se puede luchar.","A meteorite lands right on {A}. Some things you just can't fight.",{k:[0],kind:"rare",w:0.04}),
  T("d",2,"{A} y {B} descubren que se conocían de antes. Hace años, {A} le salvó la vida a {B}.","{A} and {B} realize they've met before. Years ago, {A} saved {B}'s life.",{fx:(X,a,b)=>X.both(a,b,35),kind:"rare",w:0.2}),
  T("d",2,"{A} y {B} resultan ser primos lejanos. Nadie se lo esperaba.","{A} and {B} turn out to be distant cousins. Nobody saw that coming.",{fx:(X,a,b)=>X.both(a,b,25),kind:"rare",w:0.12}),
  T("n",1,"{A} sueña con el lugar exacto donde hay provisiones. Al despertar, va y las encuentra.","{A} dreams of the exact spot where supplies are hidden. On waking, {A:they} goes and finds them.",{get:["food","water"],kind:"rare",w:0.12}),
  T("d",1,"Una manada de ciervos atraviesa el campamento de {A} en estampida. No queda nada en pie.","A herd of deer stampedes through {A}'s camp. Nothing is left standing.",{kind:"rare",w:0.15,fx:(X,a)=>{a.inv.splice(0,1)}}),
  T("d",1,"Granizo del tamaño de huevos. {A} se refugia bajo una piedra y lo ve todo desde allí.","Hail the size of eggs. {A} shelters under a rock and watches it all.",{kind:"rare",w:0.2}),
  T("d",1,"Un águila le roba a {A} la comida de las manos.","An eagle snatches the food right out of {A}'s hands.",{need:"food",use:true,kind:"rare",w:0.25}),
  T("n",1,"{A} oye cantar a alguien a lo lejos. Juraría que es su propia voz.","{A} hears someone singing in the distance. {A:they}'d swear it's {A:their} own voice.",{kind:"rare",w:0.12}),
  T("d",1,"Un terremoto abre una grieta a los pies de {A}. Salta justo a tiempo.","An earthquake opens a crack at {A}'s feet. {A:they} jumps just in time.",{kind:"rare",w:0.15}),
  T("d",1,"Un terremoto abre una grieta bajo {A} y se la traga.","An earthquake opens a crack beneath {A} and swallows {A:them} whole.",{k:[0],kind:"rare",w:0.05}),
  T("d",2,"{A} encuentra a {B} atrapad{B:o} bajo un árbol caído y le saca de allí.","{A} finds {B} trapped under a fallen tree and pulls {B:them} free.",{fx:(X,a,b)=>X.add(b,a,40),kind:"rare",w:0.2}),
  T("d",1,"{A} encuentra una cámara de fotos antigua con un carrete lleno. Las fotos son de este mismo sitio.","{A} finds an old camera with a full roll of film. The photos are of this very place.",{kind:"rare",w:0.12}),
  T("n",1,"Una aurora tiñe el cielo de verde. {A} se queda mirándola hasta el amanecer.","An aurora paints the sky green. {A} watches it until dawn.",{kind:"rare",w:0.15}),

  // ---- objetos legendarios: rarísimos ----
  T("d",1,"{A} levanta una losa suelta y encuentra algo que nadie debería haber dejado ahí.","{A} lifts a loose slab and finds something nobody should have left there.",{get:"legend",kind:"rare",w:0.06}),
  T("d",1,"{A} encuentra un arma extraordinaria en manos de un esqueleto. Ya no la va a necesitar.","{A} finds an extraordinary weapon in a skeleton's hands. It won't be needing it.",{get:"crossbow",kind:"rare",w:0.07}),
  T("d",1,"Entre los escombros, {A} encuentra una protección casi intacta. Le queda como un guante.","In the rubble, {A} finds nearly intact protective gear. Fits like a glove.",{get:"armor",kind:"rare",w:0.07}),
  T("n",1,"{A} encuentra una prenda extraña que se confunde con todo lo que tiene alrededor.","{A} finds a strange garment that blends into everything around it.",{get:"cloak",kind:"rare",w:0.07}),
  T("d",1,"{A} encuentra un objeto antiguo que brilla débilmente. Siente que le protege.","{A} finds an ancient object that glows faintly. {A:they} feels it's protecting {A:them}.",{get:"amulet",kind:"rare",w:0.06}),
  T("d",1,"{A} encuentra un frasco sellado con un líquido que no se parece a nada. La etiqueta promete milagros.","{A} finds a sealed vial of liquid like nothing else. The label promises miracles.",{get:"elixir",kind:"rare",w:0.07}),
  T("n",1,"{A} tropieza en la oscuridad con una caja. Dentro hay algo para ver de noche.","{A} trips over a box in the dark. Inside is something to see at night with.",{get:"nightvision",kind:"rare",w:0.07}),
  T("d",2,"{A} y {B} encuentran a la vez un objeto legendario. Solo uno se lo puede llevar: gana {A}.","{A} and {B} find a legendary item at the same time. Only one can take it: {A} wins.",{get:"legend",kind:"rare",w:0.04,fx:(X,a,b)=>X.add(b,a,-25)}),
  T("d",2,"{A} encuentra un objeto legendario y se lo regala a {B}.","{A} finds a legendary item and gives it to {B}.",{req:(X,a,b)=>X.sameSide(a,b)||X.partners(a,b),kind:"rare",w:0.05,fx:(X,a,b)=>{X.give(b,"armor");X.add(b,a,30)}}),

  // ---- momentos cómicos ----
  T("d",1,"{A} intenta pescar con las manos durante dos horas. Pesca una bota.","{A} tries to catch fish by hand for two hours. Catches a boot.",{kind:"comic"}),
  T("d",1,"{A} se pasa la mañana intentando encender fuego. Cuando lo consigue, empieza a llover.","{A} spends the morning trying to light a fire. The moment it works, it starts raining.",{kind:"comic"}),
  T("d",1,"{A} se esconde de un ruido terrible durante una hora. Era una ardilla.","{A} hides from a terrible noise for an hour. It was a squirrel.",{kind:"comic"}),
  T("d",1,"{A} le pone nombre a una piedra y le cuenta todos sus planes.","{A} names a rock and tells it all {A:their} plans.",{kind:"comic"}),
  T("d",1,"{A} prueba una seta desconocida. Pasa la tarde riéndose de las nubes.","{A} tries an unknown mushroom. Spends the afternoon laughing at clouds.",{kind:"comic"}),
  T("d",1,"{A} se cae al río intentando parecer ágil. Nadie lo ha visto. O eso cree.","{A} falls into the river trying to look agile. No one saw. Or so {A:they} thinks.",{kind:"comic",drink:[0]}),
  T("d",1,"{A} construye un refugio precioso. Se derrumba en cuanto se mete dentro.","{A} builds a beautiful shelter. It collapses the moment {A:they} steps in.",{kind:"comic"}),
  T("d",1,"Un mapache le roba a {A} un calcetín y no se lo devuelve.","A raccoon steals one of {A}'s socks and won't give it back.",{kind:"comic"}),
  T("d",1,"{A} intenta trepar a un árbol para otear. Se queda atascad{A:o} a medio camino toda la tarde.","{A} climbs a tree to scout. Gets stuck halfway up all afternoon.",{kind:"comic"}),
  T("d",1,"{A} ensaya en voz alta su discurso de victoria. Un pájaro le aplaude. Bueno, aletea.","{A} rehearses a victory speech out loud. A bird applauds. Well, flaps.",{kind:"comic"}),
  T("n",1,"{A} ronca tan fuerte que espanta a todos los animales de la zona. Duerme a salvo.","{A} snores so loudly it scares off every animal nearby. Sleeps safely.",{kind:"comic"}),
  T("n",1,"{A} se despierta abrazad{A:o} a un tronco y no recuerda cómo ha llegado allí.","{A} wakes up hugging a log with no idea how {A:they} got there.",{kind:"comic"}),
  T("d",2,"{A} y {B} discuten media hora sobre si una nube parece un conejo o un pato.","{A} and {B} argue for half an hour about whether a cloud looks like a rabbit or a duck.",{req:friends,fx:(X,a,b)=>X.both(a,b,5),kind:"comic"}),
  T("d",2,"{A} intenta asustar a {B} por la espalda. {B} le da un puñetazo por reflejo.","{A} tries to sneak up and scare {B}. {B} punches {A:them} on reflex.",{req:friends,kind:"comic"}),
  T("d",2,"{A} le enseña a {B} a silbar con una hoja. Pasan el día silbando fatal.","{A} teaches {B} to whistle with a leaf. They spend the day whistling terribly.",{req:friends,fx:(X,a,b)=>X.both(a,b,8),kind:"comic"}),
  T("d",2,"{A} y {B} se encuentran cara a cara, gritan a la vez y salen corriendo en direcciones opuestas.","{A} and {B} come face to face, scream at the same time and run in opposite directions.",{req:rivals,kind:"comic"}),
  T("d",2,"{A} le tiende una trampa a {B}. Cae en ella un jabalí, que persigue a los dos.","{A} sets a trap for {B}. A boar falls in and chases them both.",{req:rivals,kind:"comic"}),
  T("d",3,"{A}, {B} y {C} intentan cocinar juntos. Resultado: una cosa negra que nadie se atreve a probar.","{A}, {B} and {C} try to cook together. Result: something black nobody dares to taste.",{req:(X,a,b,c)=>X.avg(a,b)>0&&X.avg(a,c)>0,kind:"comic"}),
  T("n",2,"{A} habla en sueños y le confiesa a {B} todos sus secretos.","{A} talks in {A:their} sleep and confesses every secret to {B}.",{req:friends,fx:(X,a,b)=>X.add(b,a,6),kind:"comic"}),
  T("n",3,"{A} cuenta un chiste tan malo que {B} y {C} no pueden parar de reír en toda la noche.","{A} tells a joke so bad that {B} and {C} can't stop laughing all night.",{req:(X,a,b,c)=>X.avg(a,b)>0,fx:(X,a,b,c)=>{X.both(a,b,6);X.both(a,c,6)},kind:"comic"}),

  // ---- muertes absurdas ----
  T("d",1,"{A} se hace un selfie al borde de un barranco. Un paso de más.","{A} takes a selfie at the edge of a ravine. One step too many.",{k:[0],kind:"stupid",w:0.25}),
  T("d",1,"{A} intenta saltar de una roca a otra para impresionar. No llega.","{A} tries to jump from rock to rock to show off. Doesn't make it.",{k:[0],kind:"stupid",w:0.3}),
  T("d",1,"{A} intenta acariciar un oso. El oso no quería caricias.","{A} tries to pet a bear. The bear did not want pets.",{k:[0],kind:"stupid",w:0.3}),
  T("d",1,"{A} come unas bayas \"que seguro que no son venenosas\". Lo eran.","{A} eats some berries that \"definitely aren't poisonous\". They were.",{k:[0],kind:"stupid",w:0.3}),
  T("n",1,"{A} enciende una hoguera dentro de un tronco hueco para estar calentito. Demasiado caliente.","{A} lights a fire inside a hollow log to stay warm. Too warm.",{k:[0],kind:"stupid",w:0.25}),
  T("d",1,"{A} se asoma a un nido de avispas para ver si hay miel.","{A} peeks into a wasp nest to see if there's honey.",{k:[0],kind:"stupid",w:0.25}),
  T("d",2,"{A} reta a {B} a ver quién aguanta más bajo el agua. Gana {B}. {A} no sale.","{A} challenges {B} to see who can stay underwater longer. {B} wins. {A} doesn't come up.",{k:[0],kind:"stupid",w:0.2,req:friends}),
  T("d",2,"{A} le lanza una piedra a {B} para asustarle. Rebota y le da a {A} en la cabeza.","{A} throws a rock at {B} to scare {B:them}. It bounces back and hits {A} in the head.",{k:[0],kind:"stupid",w:0.2,req:rivals}),

  // ---- día a día y relaciones ----
  T("d",1,"{A} talla su nombre en un árbol. Por si acaso.","{A} carves {A:their} name into a tree. Just in case.",{}),
  T("d",1,"{A} encuentra un huerto abandonado y se da un festín de tomates.","{A} finds an abandoned garden and feasts on tomatoes.",{eat:[0],get:"food"}),
  T("d",1,"{A} recoge agua de lluvia en hojas grandes. Ingenio puro.","{A} collects rainwater in large leaves. Pure ingenuity.",{drink:[0],get:"water"}),
  T("d",1,"{A} se cura una herida con musgo y paciencia.","{A} treats a wound with moss and patience.",{needWound:true,heal:[0]}),
  T("d",1,"{A} se corta con una piedra afilada al buscar comida.","{A} cuts {A:themselves} on a sharp stone while foraging.",{wound:[0]}),
  T("d",1,"{A} marca con piedras un camino de vuelta por si se pierde.","{A} marks a way back with stones in case {A:they} gets lost.",{xp:[0]}),
  T("d",1,"{A} estudia las huellas del barro y adivina quién ha pasado por aquí.","{A} studies footprints in the mud and figures out who passed by.",{xp:[0]}),
  T("d",1,"{A} pasa el día entero sin ver a nadie. Empieza a echar de menos hasta a sus enemigos.","{A} spends the whole day without seeing anyone. Starts missing even {A:their} enemies.",{}),
  T("n",1,"{A} cuenta las estrellas para no pensar en lo que ha visto hoy.","{A} counts stars so as not to think about what {A:they} saw today.",{}),
  T("n",1,"{A} oye pasos alrededor toda la noche. Por la mañana no hay huellas.","{A} hears footsteps around all night. In the morning there are no tracks.",{}),
  T("d",2,"{A} y {B} hacen un pacto: si uno cae, el otro llevará su mensaje a casa.","{A} and {B} make a pact: if one falls, the other will carry their message home.",{req:friends,fx:(X,a,b)=>X.both(a,b,20)}),
  T("d",2,"{A} le cura las ampollas de los pies a {B}. Un gesto pequeño que {B} no olvida.","{A} tends to {B}'s blistered feet. A small gesture {B} won't forget.",{req:friends,fx:(X,a,b)=>X.add(b,a,15)}),
  T("d",2,"{A} comparte con {B} su último trozo de pan.","{A} shares {A:their} last piece of bread with {B}.",{need:"food",use:true,eat:[1],fx:(X,a,b)=>X.add(b,a,25)}),
  T("d",2,"{A} le roba la cantimplora a {B} mientras está distraíd{B:o}.","{A} steals {B}'s canteen while {B:they}'s distracted.",{req:(X,a,b)=>rivals(X,a,b)&&b.inv.includes("water"),fx:(X,a,b)=>{X.take(b,a,"water");X.add(b,a,-25)}}),
  T("d",2,"{A} sorprende a {B} y le deja herid{B:o}, pero {B} consigue escapar.","{A} ambushes {B} and wounds {B:them}, but {B} manages to escape.",{req:rivals,wound:[1],fx:(X,a,b)=>X.add(b,a,-35)}),
  T("d",2,"{A} y {B} se enfrentan, pero ninguno puede con el otro. Se separan agotados.","{A} and {B} clash, but neither can beat the other. They part exhausted.",{req:rivals,fx:(X,a,b)=>X.both(a,b,-10)}),
  T("d",2,"{A} perdona la vida a {B} cuando la tenía en sus manos.","{A} spares {B}'s life when {A:they} had {B:them} at {A:their} mercy.",{req:rivals,fx:(X,a,b)=>X.add(b,a,40)}),
  T("n",2,"{A} hace guardia toda la noche para que {B} pueda dormir.","{A} keeps watch all night so {B} can sleep.",{req:friends,fx:(X,a,b)=>X.add(b,a,15)}),
  T("n",2,"{A} y {B} se cuentan qué harán cuando todo esto termine.","{A} and {B} tell each other what they'll do when this is all over.",{req:friends,fx:(X,a,b)=>X.both(a,b,12)}),
  T("d",3,"{A} media entre {B} y {C}, que estaban a punto de matarse.","{A} mediates between {B} and {C}, who were about to kill each other.",{req:(X,a,b,c)=>X.avg(b,c)<-10,fx:(X,a,b,c)=>{X.both(b,c,20);X.add(b,a,10);X.add(c,a,10)}}),
  T("d",3,"{A} y {B} acorralan a {C}, que se salva saltando a un río.","{A} and {B} corner {C}, who escapes by jumping into a river.",{req:(X,a,b,c)=>X.sameSide(a,b)&&!X.sameSide(a,c),fx:(X,a,b,c)=>X.add(c,a,-30)}),
  T("d",3,"{A}, {B} y {C} encuentran un almacén lleno y por una vez hay para todos.","{A}, {B} and {C} find a full storeroom and for once there's enough for everyone.",{get:"pack",fx:(X,a,b,c)=>{X.give(b,"food");X.give(c,"water")},w:0.5})
];

export const COURT = [
  // ---- insólitos en la corte ----
  T("c",1,"Nace un ternero de dos cabezas en las tierras de {hA}. Los sacerdotes lo toman como un augurio.","A two-headed calf is born on {hA}'s lands. The priests call it an omen.",{kind:"rare",w:0.15,fx:(X,a)=>X.stat(a,"diplo",3)}),
  T("c",1,"Un cometa cruza el cielo sobre el castillo de {hA}. {A} lo declara una señal de victoria.","A comet streaks above {hA}'s castle. {A} declares it a sign of victory.",{kind:"rare",w:0.15,fx:(X,a)=>X.stat(a,"army",4)}),
  T("c",1,"{A} encuentra en la biblioteca un mapa de un tesoro de los antiguos reyes. Y es real.","{A} finds a map to the old kings' treasure in the library. And it's real.",{kind:"rare",w:0.12,fx:(X,a)=>X.stat(a,"wealth",20)}),
  T("c",2,"Un adivino ambulante le predice a {A} que morirá a manos de {B}. {A} no vuelve a dormir tranquil{A:o}.","A wandering seer predicts {A} will die at {B}'s hands. {A} never sleeps easy again.",{kind:"rare",w:0.15,fx:(X,a,b)=>X.add(a,b,-30)}),
  T("c",1,"Un dragón de verdad sobrevuela las tierras de {hA}. Luego desaparece y nadie sabe si fue un sueño.","A real dragon flies over {hA}'s lands. Then it vanishes, and no one knows if it was a dream.",{kind:"rare",w:0.06}),
  T("c",1,"Aparece en la corte alguien que dice ser hermano perdido de {A}. Tiene el mismo lunar.","Someone arrives at court claiming to be {A}'s lost sibling. Same birthmark.",{kind:"rare",w:0.1,fx:(X,a)=>X.stat(a,"army",3)}),
  T("w",1,"Una niebla espesa cubre el campo de batalla. Cuando se levanta, el ejército de {hA} ha cambiado de sitio sin saber cómo.","A thick fog covers the battlefield. When it lifts, {hA}'s army has moved without knowing how.",{kind:"rare",w:0.12}),
  T("c",1,"Un rayo parte en dos el estandarte de {hA}. Mal presagio.","Lightning splits {hA}'s banner in two. Bad omen.",{kind:"rare",w:0.15,fx:(X,a)=>X.stat(a,"diplo",-3)}),

  // ---- comedia de corte ----
  T("c",1,"{A} confunde al embajador de otra casa con un criado y le pide más vino.","{A} mistakes another house's ambassador for a servant and asks for more wine.",{kind:"comic",fx:(X,a)=>X.stat(a,"diplo",-2)}),
  T("c",1,"El halcón de {A} se escapa y se lleva la peluca del mayordomo.","{A}'s falcon escapes and flies off with the steward's wig.",{kind:"comic"}),
  T("c",1,"{A} se queda dormid{A:o} en pleno consejo y ronca. Nadie se atreve a despertarle.","{A} falls asleep mid-council and snores. Nobody dares wake {A:them}.",{kind:"comic"}),
  T("c",1,"{A} intenta componer un poema épico sobre {hA}. Rima \"gloria\" con \"zanahoria\".","{A} tries to write an epic poem about {hA}. Rhymes \"glory\" with \"gory\" eleven times.",{kind:"comic"}),
  T("c",2,"{A} y {B} se presentan a la cena con el mismo traje. Silencio incómodo.","{A} and {B} show up at dinner in the same outfit. Awkward silence.",{kind:"comic",fx:(X,a,b)=>X.both(a,b,-4)}),
  T("c",2,"{A} reta a {B} a un concurso de beber. Los dos acaban cantando abrazados.","{A} challenges {B} to a drinking contest. Both end up singing arm in arm.",{kind:"comic",fx:(X,a,b)=>X.both(a,b,15)}),
  T("c",2,"{A} le manda a {B} una carta de amor por error. Era para su caballo.","{A} sends {B} a love letter by mistake. It was meant for {A:their} horse.",{kind:"comic"}),
  T("w",1,"El caballo de {A} se niega a avanzar hasta que le dan una manzana. Toda la columna espera.","{A}'s horse refuses to move until it gets an apple. The whole column waits.",{kind:"comic"}),
  T("c",1,"{A} se atraganta con una espina de pescado en el banquete. Ni guerra ni veneno: una espina.","{A} chokes on a fishbone at the feast. No war, no poison: a fishbone.",{k:[0],kind:"stupid",w:0.15}),
  T("w",1,"{A} quiere arengar a sus tropas desde lo alto de una muralla. Resbala.","{A} wants to rally the troops from atop a wall. Slips.",{k:[0],kind:"stupid",w:0.15}),

  // ---- intrigas y vida de corte ----
  T("c",1,"{A} descubre que un consejero de {hA} lleva años robando. Lo hace colgar.","{A} discovers one of {hA}'s advisors has been stealing for years. Has him hanged.",{fx:(X,a)=>X.stat(a,"wealth",8)}),
  T("c",1,"Una mala cosecha deja hambrientas las tierras de {hA}.","A bad harvest leaves {hA}'s lands hungry.",{fx:(X,a)=>X.stat(a,"wealth",-8)}),
  T("c",1,"Los mercaderes del puerto pagan a {hA} por protección. Las arcas se llenan.","The port merchants pay {hA} for protection. The coffers fill up.",{fx:(X,a)=>X.stat(a,"wealth",10)}),
  T("c",1,"{A} recibe a un caballero errante y le ofrece un puesto en el ejército de {hA}.","{A} receives a wandering knight and offers a place in {hA}'s army.",{fx:(X,a)=>X.stat(a,"army",4)}),
  T("c",2,"{A} intercepta un cuervo de {hB} y lee sus planes.","{A} intercepts a raven from {hB} and reads their plans.",{req:(X,a,b)=>X.hs(a,b)!=="same",xp:[0]}),
  T("c",2,"{A} sorprende a {B} hablando mal de {hA}. Lo apunta en su lista.","{A} overhears {B} badmouthing {hA}. Adds {B:them} to the list.",{req:(X,a,b)=>X.hs(a,b)!=="same",fx:(X,a,b)=>X.add(a,b,-20)}),
  T("c",2,"{A} y {B} cabalgan juntos de caza y vuelven siendo amigos.","{A} and {B} go riding on a hunt together and come back friends.",{fx:(X,a,b)=>X.both(a,b,15)}),
  T("c",2,"{A} le regala a {B} una espada forjada en su herrería.","{A} gives {B} a sword forged in {A:their} smithy.",{fx:(X,a,b)=>{X.add(b,a,15);X.lv(b,1)}}),
  T("w",2,"{A} le salva la vida a {B} en una escaramuza.","{A} saves {B}'s life in a skirmish.",{req:(X,a,b)=>X.hs(a,b)==="same"||X.hs(a,b)==="ally",fx:(X,a,b)=>X.add(b,a,35)}),
  T("w",2,"{A} hiere a {B} en una escaramuza en la frontera.","{A} wounds {B} in a border skirmish.",{req:(X,a,b)=>X.hs(a,b)==="war",wound:[1]}),
  T("w",1,"Las fiebres del campamento se llevan a varios soldados de {hA}.","Camp fever takes several of {hA}'s soldiers.",{fx:(X,a)=>X.stat(a,"army",-5)}),
  T("w",1,"{A} encuentra un vado secreto que acorta la marcha de {hA} un día entero.","{A} finds a secret ford that shortens {hA}'s march by a whole day.",{xp:[0],fx:(X,a)=>X.stat(a,"army",2)})
];

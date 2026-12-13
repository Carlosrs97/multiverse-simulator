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

// ---- Eventos de cada terreno: solo ocurren donde tienen sentido ----
const B = (bio) => ({ bio });
export const TERRAIN = [
  // bosque
  T("d",1,"{A} sigue el rastro de un ciervo por el bosque y vuelve con la cena.","{A} tracks a deer through the woods and comes back with dinner.",{eat:[0],get:"food",...B(["forest"])}),
  T("d",1,"{A} encuentra un panal en un tronco hueco. Le pican, pero merece la pena.","{A} finds a honeycomb in a hollow trunk. Gets stung, but it's worth it.",{eat:[0],...B(["forest"])}),
  T("n",1,"{A} duerme en lo alto de un árbol, atad{A:o} a una rama para no caerse.","{A} sleeps high up a tree, tied to a branch so as not to fall.",{...B(["forest"])}),
  T("d",2,"{A} tiende una emboscada a {B} desde la maleza. No le da tiempo ni a girarse.","{A} ambushes {B} from the undergrowth. {B:they} doesn't even have time to turn.",{k:[1],by:[0],...B(["forest"]),w:0.8}),
  T("d",2,"{A} y {B} se pierden juntos en lo más espeso del bosque y salen amigos.","{A} and {B} get lost together deep in the woods and come out friends.",{fx:(X,a,b)=>X.both(a,b,20),...B(["forest"])}),
  T("d",1,"Una rama seca cruje bajo {A} y delata su escondite. Sale corriendo a tiempo.","A dry branch snaps under {A} and gives away the hiding spot. {A:they} runs just in time.",{...B(["forest"])}),
  // pradera
  T("d",1,"{A} cruza la pradera a la carrera: en campo abierto se siente un blanco fácil.","{A} sprints across the meadow: out in the open {A:they} feels like an easy target.",{...B(["meadow"])}),
  T("d",1,"{A} encuentra fresas silvestres entre la hierba alta.","{A} finds wild strawberries in the tall grass.",{eat:[0],get:"food",...B(["meadow"])}),
  T("d",2,"{A} ve venir a {B} desde lejos en la pradera y le espera con el arma preparada. {B} se lo piensa y se va.","{A} sees {B} coming from afar across the meadow and waits, weapon ready. {B} thinks twice and leaves.",{...B(["meadow"])}),
  T("d",2,"{A} persigue a {B} por campo abierto hasta que {B} no puede más.","{A} chases {B} across open ground until {B} can't go on.",{k:[1],by:[0],...B(["meadow"]),w:0.7}),
  T("n",1,"Tumbad{A:o} en la hierba alta, {A} pasa la noche escondid{A:o} a la vista de todos.","Lying in the tall grass, {A} spends the night hidden in plain sight.",{...B(["meadow"])}),
  // lago
  T("d",1,"{A} pesca en el lago con una lanza improvisada. Hoy hay suerte.","{A} spearfishes in the lake with a makeshift spear. Lucky today.",{eat:[0],get:"food",...B(["lake"])}),
  T("d",1,"{A} se da un baño en el lago y se siente persona por primera vez en días.","{A} bathes in the lake and feels human for the first time in days.",{drink:[0],...B(["lake"])}),
  T("d",2,"{A} hunde a {B} en el agua del lago hasta que deja de moverse.","{A} holds {B} under the lake water until {B:they} stops moving.",{k:[1],by:[0],...B(["lake"]),w:0.6}),
  T("d",2,"{A} saca a {B} del lago cuando estaba a punto de ahogarse.","{A} pulls {B} out of the lake just before {B:they} drowns.",{fx:(X,a,b)=>X.add(b,a,40),...B(["lake"])}),
  T("d",1,"{A} construye una balsa y cruza el lago sin mojarse. Casi.","{A} builds a raft and crosses the lake without getting wet. Almost.",{kind:"comic",...B(["lake"])}),
  // pantano
  T("d",1,"Una sanguijuela del pantano se pega a {A}. Tarda una hora en quitársela.","A swamp leech latches onto {A}. It takes an hour to get it off.",{kind:"comic",...B(["swamp"])}),
  T("d",1,"{A} se hunde en el fango del pantano hasta la cintura. Sale a duras penas.","{A} sinks into the swamp mud up to the waist. Barely gets out.",{wound:[0],...B(["swamp"])}),
  T("d",1,"{A} se hunde en el lodazal y nadie llega a tiempo.","{A} sinks into the bog and no one gets there in time.",{k:[0],...B(["swamp"]),w:0.3}),
  T("n",1,"Los ruidos del pantano no dejan dormir a {A}. Algo se mueve en el agua.","The swamp noises keep {A} awake. Something moves in the water.",{...B(["swamp"])}),
  T("d",2,"{A} empuja a {B} a la parte más profunda del pantano.","{A} pushes {B} into the deepest part of the swamp.",{k:[1],by:[0],...B(["swamp"]),w:0.5}),
  // montaña
  T("d",1,"{A} sube a la cumbre y ve el mapa entero. Ahora sabe dónde está cada uno.","{A} climbs to the summit and sees the whole map. Now {A:they} knows where everyone is.",{xp:[0],...B(["mountain"])}),
  T("d",1,"Un desprendimiento de rocas casi aplasta a {A} en la ladera.","A rockslide almost crushes {A} on the slope.",{wound:[0],...B(["mountain"])}),
  T("d",2,"{A} empuja a {B} por el barranco durante una pelea.","{A} pushes {B} off the ravine during a fight.",{k:[1],by:[0],...B(["mountain"]),w:0.7}),
  T("d",2,"{A} y {B} se atan con una cuerda para cruzar la cornisa. Ninguno suelta al otro.","{A} and {B} rope themselves together to cross the ledge. Neither lets go.",{need:"rope",fx:(X,a,b)=>X.both(a,b,25),...B(["mountain"])}),
  T("n",1,"El frío de la montaña cala hasta los huesos de {A}.","The mountain cold seeps into {A}'s bones.",{...B(["mountain"])}),
  // cuevas
  T("d",1,"{A} explora una cueva con una antorcha y encuentra pinturas antiguas en la pared.","{A} explores a cave by torchlight and finds ancient paintings on the wall.",{need:"torch",xp:[0],...B(["caves"])}),
  T("d",1,"{A} se golpea la cabeza con una estalactita. Ve estrellas un buen rato.","{A} hits {A:their} head on a stalactite. Sees stars for a good while.",{kind:"comic",...B(["caves"])}),
  T("n",1,"Murciélagos salen en tromba de la cueva y {A} grita como nunca.","Bats burst out of the cave and {A} screams like never before.",{kind:"comic",...B(["caves"])}),
  T("d",2,"{A} espera a {B} en la oscuridad de la gruta. {B} no llega a ver de dónde viene el golpe.","{A} waits for {B} in the darkness of the grotto. {B} never sees where the blow comes from.",{k:[1],by:[0],...B(["caves"]),w:0.7}),
  T("d",1,"{A} encuentra agua filtrándose por la roca de la cueva. Fresca y limpia.","{A} finds water seeping through the cave rock. Cool and clean.",{drink:[0],get:"water",...B(["caves"])}),
  // desierto
  T("d",1,"{A} encuentra un oasis entre las dunas. Bebe hasta no poder más.","{A} finds an oasis among the dunes. Drinks until {A:they} can't anymore.",{drink:[0],get:"water",...B(["desert"])}),
  T("d",1,"Un escorpión pica a {A} en el tobillo.","A scorpion stings {A} on the ankle.",{wound:[0],...B(["desert"])}),
  T("d",1,"{A} camina toda la tarde por el desierto sin una gota de agua. Las fuerzas se le van.","{A} walks across the desert all afternoon without a drop of water. {A:their} strength fades.",{...B(["desert"])}),
  T("d",2,"{A} y {B} se reparten la última agua en mitad del desierto. Nace algo más que una alianza.","{A} and {B} split the last water in the middle of the desert. Something more than an alliance is born.",{need:"water",use:true,fx:(X,a,b)=>X.both(a,b,30),...B(["desert"])}),
  T("d",1,"{A} cae en arenas movedizas y desaparece bajo las dunas.","{A} falls into quicksand and disappears beneath the dunes.",{k:[0],...B(["desert"]),w:0.3}),
  // ruinas
  T("d",1,"{A} rebusca entre las ruinas y encuentra una caja intacta.","{A} rummages through the ruins and finds an intact box.",{get:"pack",...B(["ruins"])}),
  T("d",1,"Un muro derruido se viene abajo junto a {A}.","A crumbling wall collapses next to {A}.",{wound:[0],...B(["ruins"])}),
  T("d",2,"{A} y {B} se esconden en las ruinas y se cuentan qué había aquí antes.","{A} and {B} hide in the ruins and wonder what used to be here.",{fx:(X,a,b)=>X.both(a,b,12),...B(["ruins"])}),
  T("d",2,"{A} usa las ruinas para acorralar a {B} en un callejón sin salida.","{A} uses the ruins to corner {B} in a dead end.",{k:[1],by:[0],...B(["ruins"]),w:0.7}),
  T("n",1,"{A} oye pasos entre las columnas rotas. Pasa la noche en vela.","{A} hears footsteps among the broken columns. Spends the night awake.",{...B(["ruins"])}),
  // ciudad y barrios (apocalipsis)
  T("d",1,"{A} entra en una farmacia saqueada y encuentra un botiquín que se les pasó a todos.","{A} enters a looted pharmacy and finds a med kit everyone missed.",{get:"medkit",...B(["city","suburb"])}),
  T("d",1,"{A} sube a una azotea y desde allí vigila la calle entera.","{A} climbs onto a rooftop and watches the whole street from there.",{xp:[0],...B(["city"])}),
  T("d",1,"{A} encuentra un coche con las llaves puestas. No arranca.","{A} finds a car with the keys in. It won't start.",{kind:"comic",...B(["city","suburb"])}),
  T("d",1,"{A} vacía una despensa en una casa de los barrios. Hoy se cena bien.","{A} empties a pantry in a suburban house. Good dinner tonight.",{eat:[0],get:"food",...B(["suburb"])}),
  T("d",2,"{A} y {B} se atrincheran en un portal y se turnan para hacer guardia.","{A} and {B} barricade themselves in a doorway and take turns on watch.",{fx:(X,a,b)=>X.both(a,b,15),...B(["city","suburb"])}),
  T("d",2,"{A} deja caer algo pesado desde un tejado justo encima de {B}.","{A} drops something heavy from a rooftop right on top of {B}.",{k:[1],by:[0],...B(["city"]),w:0.6}),
  T("n",1,"La alarma de un coche suena en mitad de la noche. {A} no pega ojo.","A car alarm goes off in the middle of the night. {A} doesn't sleep a wink.",{...B(["city","suburb"])})
];

// ---- Más eventos para cualquier sitio ----
export const MORE = [
  T("d",1,"{A} afila su arma durante horas. Por si acaso.","{A} sharpens {A:their} weapon for hours. Just in case.",{xp:[0]}),
  T("d",1,"{A} encuentra una mochila abandonada con una nota: \"Lo siento\".","{A} finds an abandoned backpack with a note: \"I'm sorry\".",{get:"pack"}),
  T("d",1,"{A} practica puntería con piedras contra un tronco. Mejora mucho.","{A} practises aim by throwing stones at a trunk. Gets much better.",{xp:[0]}),
  T("n",1,"{A} hace guardia toda la noche y no pasa nada. Lo cual también da miedo.","{A} keeps watch all night and nothing happens. Which is scary too.",{}),
  T("d",2,"{A} y {B} se cruzan, se miran y deciden que hoy no es el día.","{A} and {B} cross paths, stare at each other, and decide today isn't the day.",{}),
  T("d",2,"{A} roba a {B} mientras le habla de lo mucho que confía en {B:el}.","{A} robs {B} while telling {B:them} how much {A:they} trusts {B:them}.",{steal:true,fx:(X,a,b)=>X.add(b,a,-20)}),
  T("d",2,"{A} le enseña a {B} a fabricar trampas.","{A} teaches {B} to build traps.",{xp:[1],fx:(X,a,b)=>X.both(a,b,10)}),
  T("d",2,"{A} hiere a {B} con una trampa que había preparado.","{A} wounds {B} with a trap {A:they} had set.",{wound:[1],fx:(X,a,b)=>X.add(b,a,-30)}),
  T("d",2,"{A} desafía a {B} a un duelo. {B} gana sin despeinarse.","{A} challenges {B} to a duel. {B} wins without breaking a sweat.",{k:[0],by:[1],w:0.6}),
  T("d",3,"{A}, {B} y {C} se reparten un botín. Nadie queda contento.","{A}, {B} and {C} split a haul. Nobody's happy.",{get:"pack",fx:(X,a,b,c)=>{X.both(b,c,-8)}}),
  T("d",3,"{A} convence a {B} y {C} de que no se maten entre ellos. Por hoy.","{A} talks {B} and {C} out of killing each other. For today.",{req:(X,a,b,c)=>X.avg(b,c)<0,fx:(X,a,b,c)=>X.both(b,c,15)}),
  T("n",2,"{A} y {B} comparten una manta y hablan de lo que echan de menos.","{A} and {B} share a blanket and talk about what they miss.",{fx:(X,a,b)=>X.both(a,b,14)})
];

// ---- Guerra de Casas en el mapa: escaramuzas y viajes según el terreno ----
export const COURT_FIELD = [
  T("w",1,"La columna de {hA} se pierde en el bosque y llega tarde a la cita.","{hA}'s column gets lost in the forest and arrives late.",{bio:["forest"],fx:(X,a)=>X.stat(a,"army",-2)}),
  T("w",2,"{A} tiende una emboscada a {B} en el bosque. La escolta de {B} cae entera.","{A} ambushes {B} in the forest. {B}'s whole escort falls.",{bio:["forest"],req:(X,a,b)=>X.hs(a,b)==="war",fx:(X,a,b)=>X.stat(b,"army",-6)}),
  T("w",1,"La caballería de {hA} arrasa en campo abierto.","{hA}'s cavalry sweeps the open field.",{bio:["meadow"],fx:(X,a)=>X.stat(a,"army",4)}),
  T("w",1,"{A} cruza el río con sus hombres. Varios se ahogan en la corriente.","{A} crosses the river with {A:their} men. Several drown in the current.",{bio:["lake","swamp"],fx:(X,a)=>X.stat(a,"army",-4)}),
  T("w",1,"Las fiebres del pantano diezman a los soldados de {hA}.","Swamp fever decimates {hA}'s soldiers.",{bio:["swamp"],fx:(X,a)=>X.stat(a,"army",-5)}),
  T("w",1,"{A} ocupa el paso de montaña: nadie puede cruzar sin su permiso.","{A} takes the mountain pass: no one crosses without {A:their} leave.",{bio:["mountain"],xp:[0],fx:(X,a)=>X.stat(a,"diplo",3)}),
  T("w",2,"{A} y {B} pelean en un desfiladero. Solo uno baja.","{A} and {B} fight in a gorge. Only one comes down.",{bio:["mountain"],k:[1],by:[0],req:(X,a,b)=>X.hs(a,b)==="war",w:0.6}),
  T("w",1,"{A} esconde el tesoro de {hA} en una cueva que solo conoce {A:el}.","{A} hides {hA}'s treasure in a cave only {A:they} knows.",{bio:["caves"],fx:(X,a)=>X.stat(a,"wealth",5)}),
  T("w",1,"El sol del desierto agota a la tropa de {hA}. Tienen que volver atrás.","The desert sun exhausts {hA}'s troops. They have to turn back.",{bio:["desert"],fx:(X,a)=>X.stat(a,"army",-3)}),
  T("w",1,"{A} encuentra entre las ruinas el escudo de una casa ya olvidada.","{A} finds among the ruins the crest of a long-forgotten house.",{bio:["ruins"],xp:[0],fx:(X,a)=>X.stat(a,"diplo",2)}),
  T("w",2,"{A} y {B} se encuentran en las ruinas para negociar en secreto.","{A} and {B} meet in the ruins to negotiate in secret.",{bio:["ruins"],fx:(X,a,b)=>X.both(a,b,15)}),
  T("c",1,"{A} organiza un torneo en {hA}. El pueblo le adora.","{A} holds a tournament at {hA}. The people adore {A:them}.",{fx:(X,a)=>X.stat(a,"diplo",4)}),
  T("c",2,"{A} y {B} juegan al ajedrez toda la noche. {B} gana y {A} no lo soporta.","{A} and {B} play chess all night. {B} wins and {A} can't stand it.",{kind:"comic",fx:(X,a,b)=>X.add(a,b,-6)}),
  T("c",1,"Un juglar compone una canción burlándose de {A}. Toda la corte la canta.","A minstrel writes a song mocking {A}. The whole court sings it.",{kind:"comic",fx:(X,a)=>X.stat(a,"diplo",-2)})
];

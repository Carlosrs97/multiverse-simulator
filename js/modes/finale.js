// Finales épicos, comunes a todos los universos.
// Cuando solo quedan dos bandos y poca gente, la partida no se decide con un
// evento suelto: hay un duelo (o una batalla final) contado en varios golpes,
// con presentación según lo que haya entre los dos, golpes que cambian de mano,
// uso de objetos, remontadas y un golpe final. Si los dos últimos son pareja,
// el final es otro: sacrificio, traición o un duelo entre lágrimas.
// Fichas: {A} quien gana el golpe, {B} quien lo recibe, {X} alguien ya caído.
import { L } from "../engine.js";

const pool = (...xs) => xs.map(([es, en]) => L(es, en));

export const FINALE = {
  title: L("El duelo final", "The final duel"),
  titleBattle: L("La batalla final", "The final battle"),
  titleLovers: L("El final de los amantes", "The lovers' ending"),
  stormGather: L("La tormenta ya no deja sitio: {A} y {B} acaban frente a frente en {Z}.", "The storm leaves no room: {A} and {B} end up face to face in {Z}."),

  // Presentación según lo que haya entre los dos.
  intro: pool(
    ["Solo quedan {A} y {B}. Se miran desde lejos y saben que esto se acaba aquí.", "Only {A} and {B} remain. They lock eyes from afar and know it ends here."],
    ["El silencio pesa. {A} y {B} caminan en círculo, midiéndose.", "The silence is heavy. {A} and {B} circle each other, sizing each other up."],
    ["{A} y {B} se encuentran por fin. No hace falta decir nada.", "{A} and {B} finally meet. Nothing needs to be said."],
    ["Todo el mundo contiene la respiración: {A} contra {B}, por todo.", "Everyone holds their breath: {A} against {B}, for everything."]
  ),
  introRevenge: pool(
    ["{A} tiene delante a quien mató a {X}. Lleva toda la partida esperando este momento.", "{A} is face to face with whoever killed {X}. {A} has waited the whole game for this."],
    ["\"Esto es por {X}\", le dice {A} a {B} antes de lanzarse.", "\"This is for {X},\" {A} tells {B} before charging."]
  ),
  introAllies: pool(
    ["{A} y {B} llegaron juntos hasta aquí. Ahora el pacto ya no sirve: solo puede quedar uno.", "{A} and {B} made it this far together. Now the pact is worthless: only one can remain."],
    ["{A} le tiende la mano a {B} por última vez. Después, ambos desenvainan.", "{A} offers {B} a hand one last time. Then both draw their weapons."]
  ),
  introRivals: pool(
    ["{A} y {B} se odian desde el primer día. Por fin no hay nadie en medio.", "{A} and {B} have hated each other since day one. At last there's no one in between."],
    ["{A} sonríe al ver a {B}: \"Sabía que serías tú\".", "{A} smiles when {A:they} sees {B}: \"I knew it would be you.\""]
  ),
  introExes: pool(
    ["{A} y {B} se quisieron una vez. Ahora tienen que matarse.", "{A} and {B} once loved each other. Now they have to kill each other."]
  ),
  breakPact: L("El pacto entre {A} y {B} se rompe.", "The pact between {A} and {B} breaks."),

  // Golpes. {A} se impone en este intercambio.
  beat: pool(
    ["{A} se lanza primero y obliga a {B} a retroceder.", "{A} strikes first and forces {B} back."],
    ["{A} esquiva por centímetros y contraataca a {B}.", "{A} dodges by inches and counters {B}."],
    ["{A} y {B} ruedan por el suelo; {A} queda encima.", "{A} and {B} roll on the ground; {A} ends up on top."],
    ["{A} lee el movimiento de {B} y le hace pagar el error.", "{A} reads {B}'s move and makes {B:them} pay for the mistake."],
    ["El choque es brutal. {A} aguanta mejor el golpe que {B}.", "The clash is brutal. {A} takes the hit better than {B}."],
    ["{A} lanza tierra a los ojos de {B} y gana unos segundos.", "{A} throws dirt in {B}'s eyes and buys a few seconds."],
    ["{A} empuja a {B} contra una roca y le deja sin aire.", "{A} slams {B} into a rock and knocks the wind out of {B:them}."],
    ["{B} tropieza en el peor momento y {A} no lo desaprovecha.", "{B} stumbles at the worst moment and {A} doesn't waste it."]
  ),
  beatWound: pool(
    ["{A} le hace un corte profundo a {B} en el brazo.", "{A} lands a deep cut on {B}'s arm."],
    ["{A} alcanza a {B} en el costado. Empieza a sangrar.", "{A} catches {B} in the side. {B} starts bleeding."],
    ["Un golpe de {A} le deja a {B} la pierna tocada.", "A blow from {A} leaves {B} limping."]
  ),
  comeback: pool(
    ["Parecía acabad{A:o}, pero {A} se levanta y sorprende a {B}.", "{A} looked finished, but gets up and surprises {B}."],
    ["Con lo último que le queda, {A} le da la vuelta al duelo contra {B}.", "With the last of {A:their} strength, {A} turns the duel around on {B}."],
    ["{B} ya celebraba, pero {A} no se rinde y recupera el terreno.", "{B} was already celebrating, but {A} won't quit and fights back."]
  ),
  trait: {
    cunning: L("{A} finge una caída y, cuando {B} se acerca, ataca.", "{A} fakes a fall and strikes as {B} closes in."),
    strong: L("{A} levanta a {B} del suelo y lo estampa contra la tierra.", "{A} lifts {B} off the ground and slams {B:them} down."),
    lucky: L("La hoja de {B} se rompe justo antes de alcanzar a {A}. La suerte sigue de su lado.", "{B}'s blade snaps right before it reaches {A}. Luck is still on {A:their} side."),
    clumsy: L("{B} resbala solo. {A} no se lo puede creer.", "{B} slips on {B:their} own. {A} can't believe it."),
    aggressive: L("{A} no da ni un respiro: golpe tras golpe, {B} solo puede taparse.", "{A} gives no quarter: blow after blow, {B} can only cover up."),
    wise: L("{A} lleva todo el combate estudiando a {B}. Ya sabe cómo ganarle.", "{A} has been studying {B} the whole fight. Now {A:they} knows how to win.")
  },
  item: {
    bow: L("{A} se aleja y dispara: la flecha roza a {B}.", "{A} backs off and shoots: the arrow grazes {B}."),
    spear: L("{A} mantiene a {B} a raya con la lanza.", "{A} keeps {B} at bay with the spear."),
    knife: L("{A} saca el cuchillo y {B} tiene que retroceder.", "{A} pulls the knife and {B} has to back off."),
    axe: L("El hacha de {A} parte en dos la defensa de {B}.", "{A}'s axe splits {B}'s guard in two."),
    shield: L("{A} aguanta la embestida de {B} con el escudo.", "{A} weathers {B}'s charge behind the shield."),
    explosives: L("{A} lanza su último explosivo. {B} sale despedid{B:o}.", "{A} throws {A:their} last explosive. {B} is blown off {B:their} feet."),
    flare: L("{A} enciende la bengala en la cara de {B} y le ciega.", "{A} lights the flare in {B}'s face and blinds {B:them}."),
    poison: L("{A} roza a {B} con una hoja envenenada. El veneno empieza a hacer efecto.", "{A} nicks {B} with a poisoned blade. The poison starts to work."),
    torch: L("{A} agita la antorcha y {B} retrocede ante el fuego.", "{A} swings the torch and {B} backs away from the fire."),
    rope: L("{A} enreda los pies de {B} con la cuerda.", "{A} tangles {B}'s feet with the rope.")
  },
  // Golpe final: {A} gana.
  final: pool(
    ["{A} asesta el golpe final. {B} cae y no vuelve a levantarse.", "{A} lands the final blow. {B} falls and never gets up."],
    ["Un último intercambio, rápido y limpio. {A} sigue en pie; {B}, no.", "One last exchange, quick and clean. {A} is still standing; {B} isn't."],
    ["Exhaust{A:o}, {A} acaba con {B} con lo poco que le queda.", "Exhausted, {A} finishes {B} with what little {A:they} has left."],
    ["{B} se lanza a por todas, pero {A} estaba esperándolo.", "{B} goes all in, but {A} was waiting for it."]
  ),
  finalMercy: pool(
    ["{A} gana, se arrodilla junto a {B} y le cierra los ojos.", "{A} wins, kneels next to {B} and closes {B:their} eyes."],
    ["\"Lo siento\", susurra {A}. {B} cae en sus brazos.", "\"I'm sorry,\" {A} whispers. {B} falls into {A:their} arms."]
  ),
  finalRevenge: L("{A} acaba con {B}. Por fin, {X} puede descansar.", "{A} finishes {B}. At last, {X} can rest."),
  finalWords: pool(
    ["\"Gánalo por mí\", le dice {B} a {A} antes de caer.", "\"Win it for me,\" {B} tells {A} before falling."],
    ["{B} se ríe una última vez: \"Ha estado cerca\". {A} gana.", "{B} laughs one last time: \"That was close.\" {A} wins."]
  ),
  doubleKO: L("Los dos caen a la vez… y solo {A} consigue volver a levantarse. {B} ya no.", "Both go down at once… and only {A} manages to get back up. {B} doesn't."),
  yield: pool(
    ["{A} baja el arma ante {B}: \"Gánalo tú\". Y se aleja hacia la tormenta.", "{A} lowers {A:their} weapon before {B}: \"You win it.\" And walks off into the storm."],
    ["{A} se niega a matar a {B} y se deja caer por el barranco.", "{A} refuses to kill {B} and lets {A:themselves} fall off the cliff."]
  ),

  // Batalla final por equipos.
  battleIntro: L("Solo quedan {hA} y {hB}. Todo se decide ahora.", "Only {hA} and {hB} remain. It all comes down to this."),
  battleKill: pool(
    ["En plena batalla, {A} derriba a {B}.", "In the thick of battle, {A} takes down {B}."],
    ["{A} se abre paso y acaba con {B}.", "{A} cuts through and finishes {B}."],
    ["{B} cubre a los suyos hasta el final, pero {A} acaba con {B:them}.", "{B} covers {B:their} side to the end, but {A} takes {B:them} down."]
  ),
  battleTwo: L("{A} y {C} acorralan a {B}, que vende cara su vida.", "{A} and {C} corner {B}, who goes down fighting."),
  battleSave: L("{C} se lanza a proteger a {B}, pero {A} acaba con {C}.", "{C} dives to protect {B}, but {A} takes {C} down."),

  // Los dos últimos son pareja.
  loversIntro: L("Solo quedan {A} y {B}, y se quieren. Ninguno de los dos levanta el arma.", "Only {A} and {B} remain, and they love each other. Neither raises a weapon."),
  loversSacrifice: pool(
    ["{A} besa a {B} por última vez y se deja caer al vacío para que {B} pueda ganar.", "{A} kisses {B} one last time and lets {A:themselves} fall so that {B} can win."],
    ["{A} se adentra en la tormenta sin mirar atrás. \"Vive por los dos\", le dice a {B}.", "{A} walks into the storm without looking back. \"Live for both of us,\" {A:they} tells {B}."],
    ["{A} se bebe el veneno antes de que {B} pueda impedirlo.", "{A} drinks the poison before {B} can stop {A:them}."]
  ),
  loversBetray: pool(
    ["{A} abraza a {B}… y le clava el cuchillo por la espalda. \"Solo puede quedar uno\".", "{A} hugs {B}… and stabs {B:them} in the back. \"Only one can remain.\""],
    ["{A} espera a que {B} se duerma. Al amanecer solo queda {A}.", "{A} waits for {B} to fall asleep. By dawn only {A} is left."]
  ),
  loversDuel: L("{A} y {B} se lo prometen entre lágrimas: lucharán de verdad.", "{A} and {B} promise each other through tears: they'll fight for real."),
  loversFinal: L("{A} gana… y llora sobre el cuerpo de {B} hasta que se hace de noche.", "{A} wins… and weeps over {B}'s body until nightfall."),

  tag: L("Duelo final", "Final duel")
};

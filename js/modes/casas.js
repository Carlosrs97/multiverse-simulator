// Guerra de Casas — intrigas y guerra por el Trono de Ceniza.
// Cada casa tiene ejército, riqueza y diplomacia (0-100). Entre dos casas puede
// haber guerra, alianza o nada. Las casas en guerra se buscan en el campo de
// batalla; las aliadas casi nunca se atacan. Gana la última casa con miembros
// vivos y gobierna su miembro con más bajas.
import { T, L } from "../engine.js";

export const HOUSES = ["Ardent","Vorne","Halcyra","Duskmere","Ravelle","Thornwick","Myrrow","Coldharbor","Ashgrove","Valtier","Greymar","Oskaren","Brightwater","Kestrel","Umberlay","Saltmoor","Ironvale","Wyndell","Blackmere","Corvane","Elsworth","Fenhollow","Goldspire","Harrowgate"];
const SEASONS = [["Primavera","Spring"],["Verano","Summer"],["Otoño","Autumn"],["Invierno","Winter"]];

// Atajos para las condiciones
const war = (X, a, b) => X.hs(a, b) === "war";
const ally = (X, a, b) => X.hs(a, b) === "ally";
const none = (X, a, b) => X.hs(a, b) === "none";
const other = (X, a, b) => X.hs(a, b) !== "same";
const same = (X, a, b) => X.hs(a, b) === "same";

const EVENTS = [
  // ======== LA CORTE: diplomacia y economía ========
  T("c",2,"{A} propone una alianza entre {hA} y {hB}, y {B} acepta.","{A} proposes an alliance between {hA} and {hB}, and {B} accepts.",
    { w: 2.2, kind: "ally", req: (X, a, b) => none(X, a, b) && X.H(a).diplo + X.H(b).diplo > 60 && X.rel(b, a) > -30,
      fx: (X, a, b) => { X.setHs(a, b, "ally"); X.stat(a, "diplo", 5); X.stat(b, "diplo", 5); } }),
  T("c",2,"{A} propone una alianza a {hB}, pero {B} se ríe en su cara.","{A} offers {hB} an alliance, but {B} laughs in {A:their} face.",
    { req: (X, a, b) => none(X, a, b), fx: (X, a, b) => { X.add(a, b, -30); X.stat(a, "diplo", -6); } }),
  T("c",2,"{A} declara la guerra a {hB} en nombre de {hA}.","{A} declares war on {hB} in the name of {hA}.",
    { w: 3, kind: "war", req: (X, a, b) => none(X, a, b) && X.H(a).army >= 30 && X.warCount(a) < 2,
      fx: (X, a, b) => { X.setHs(a, b, "war"); X.mem(b, "humiliated", { b: a }); } }),
  T("c",2,"{A} rompe la alianza con {hB}. Desde hoy, son enemigas.","{A} breaks the alliance with {hB}. From today, they are enemies.",
    { kind: "betray", req: (X, a, b) => ally(X, a, b) && X.rel(a, b) < 30, fx: (X, a, b) => { X.setHs(a, b, "war"); X.stat(a, "diplo", -12); X.mem(b, "betrayed", { b: a }); } }),
  T("c",2,"{A} y {B} firman la paz entre {hA} y {hB}.","{A} and {B} sign a peace treaty between {hA} and {hB}.",
    { w: 1.6, kind: "peace", req: (X, a, b) => war(X, a, b) && X.H(a).diplo + X.H(b).diplo > 70 && X.rel(a, b) > -50,
      fx: (X, a, b) => { X.setHs(a, b, "none"); X.stat(a, "diplo", 8); X.stat(b, "diplo", 8); } }),
  T("c",2,"{A} promete a su heredero con alguien de {hB}: nace una alianza.","{A} betroths {A:their} heir to someone from {hB}: an alliance is born.",
    { kind: "ally", req: (X, a, b) => none(X, a, b) && X.H(a).diplo >= 40, fx: (X, a, b) => { X.setHs(a, b, "ally"); X.stat(a, "wealth", -8); } }),
  T("c",1,"{A} abre una ruta comercial que llena las arcas de {hA}.","{A} opens a trade route that fills {hA}'s coffers.",{ fx: (X, a) => X.stat(a, "wealth", 15) }),
  T("c",1,"{A} recluta mercenarios con el oro de {hA}.","{A} hires sellswords with {hA}'s gold.",
    { req: (X, a) => X.H(a).wealth >= 20, fx: (X, a) => { X.stat(a, "wealth", -18); X.stat(a, "army", 20); } }),
  T("c",1,"Una mala cosecha deja vacías las arcas de {hA}.","A bad harvest empties {hA}'s coffers.",{ fx: (X, a) => X.stat(a, "wealth", -15) }),
  T("c",1,"{A} organiza un gran torneo y todas las casas acuden.","{A} hosts a great tournament and every house attends.",
    { req: (X, a) => X.H(a).wealth >= 25, fx: (X, a) => { X.stat(a, "wealth", -12); X.stat(a, "diplo", 15); X.lv(a, 1); } }),
  T("c",2,"{A} soborna a un consejero de {hB}.","{A} bribes one of {hB}'s counsellors.",
    { req: (X, a, b) => other(X, a, b) && X.H(a).wealth >= 15, fx: (X, a, b) => { X.stat(a, "wealth", -10); X.stat(b, "diplo", -10); X.stat(a, "diplo", 4); } }),
  T("c",2,"{A} descubre un complot de {hB} contra {hA}.","{A} uncovers a plot by {hB} against {hA}.",
    { req: (X, a, b) => other(X, a, b), fx: (X, a, b) => { X.add(a, b, -35); X.stat(a, "diplo", 5); X.stat(b, "diplo", -8); } }),
  T("c",1,"{A} pide un préstamo a los banqueros del puerto.","{A} takes a loan from the harbour bankers.",{ fx: (X, a) => { X.stat(a, "wealth", 22); X.stat(a, "diplo", -6); } }),
  T("c",1,"{A} entrena personalmente a los reclutas de {hA}.","{A} personally trains {hA}'s recruits.",{ xp: [0], fx: (X, a) => X.stat(a, "army", 10) }),
  T("c",1,"La peste llega a los barracones de {hA}.","Plague reaches {hA}'s barracks.",{ fx: (X, a) => X.stat(a, "army", -15) }),
  T("c",2,"{A} envía regalos a {hB} para limar asperezas.","{A} sends gifts to {hB} to smooth things over.",
    { req: (X, a, b) => other(X, a, b) && X.H(a).wealth >= 10, fx: (X, a, b) => { X.stat(a, "wealth", -8); X.stat(a, "diplo", 6); X.both(a, b, 15); } }),
  T("c",2,"{A} y {B} se reúnen en secreto: sus casas aliadas preparan el siguiente paso.","{A} and {B} meet in secret: their allied houses plan the next move.",
    { req: (X, a, b) => ally(X, a, b), fx: (X, a, b) => X.both(a, b, 15) }),
  T("c",2,"{A} y {B} discuten a puerta cerrada sobre el futuro de {hA}.","{A} and {B} argue behind closed doors about the future of {hA}.",
    { req: (X, a, b) => same(X, a, b), fx: (X, a, b) => X.both(a, b, -20) }),
  T("c",2,"{A} jura lealtad a {B} ante toda la corte de {hA}.","{A} swears loyalty to {B} before the whole court of {hA}.",
    { req: (X, a, b) => same(X, a, b), fx: (X, a, b) => X.both(a, b, 20) }),
  T("c",2,"{A} recibe un mensaje secreto de {B}.","{A} receives a secret message from {B}."),
  T("c",2,"{A} paga a un espía para vigilar a {B}.","{A} pays a spy to watch {B}."),
  T("cw",1,"{A} pasa la estación entrenando con la espada.","{A} spends the season training with the sword.",{ xp: [0] }),
  T("c",1,"{A} baja a las criptas de {hA} en busca de respuestas.","{A} descends into the crypts of {hA} looking for answers."),
  T("c",2,"{A} jura venganza contra {hB}.","{A} swears vengeance against {hB}.",{ diff: true }),
  T("c",1,"{A} rompe su pacto personal y quema la carta del acuerdo.","{A} breaks {A:their} personal pact and burns the letter.",{ al: "break" }),
  T("c",2,"{A} y {B} sellan un pacto personal ante testigos.","{A} and {B} seal a personal pact before witnesses.",{ al: "form" }),
  // corte: con muerte
  T("c",2,"{A} envenena la copa de {B}.","{A} poisons {B}'s cup.",{ k: [1], by: [0] }),
  T("c",2,"{A} hace ejecutar a {B} por traición.","{A} has {B} executed for treason.",{ k: [1], by: [0], same: true }),
  T("c",1,"{A} muere tras una larga enfermedad.","{A} dies after a long illness.",{ k: [0] }),
  T("c",2,"Un asesino a sueldo enviado por {A} acaba con {B}.","An assassin hired by {A} ends {B}.",
    { k: [1], by: [0], req: (X, a, b) => !ally(X, a, b) && !same(X, a, b) && X.H(a).wealth >= 15, fx: (X, a) => X.stat(a, "wealth", -10) }),
  T("c",2,"{A} traiciona a su propia sangre: {B} muere en el patio.","{A} betrays {A:their} own blood: {B} dies in the courtyard.",{ k: [1], by: [0], same: true }),
  T("c",2,"{A} cae por las escaleras de la torre. Nadie vio a {B} cerca… casi nadie.","{A} falls down the tower stairs. Nobody saw {B} nearby… almost nobody.",{ k: [0], by: [1] }),
  T("c",1,"{A} es acusad{A:o} de traición y ejecutad{A:o} al amanecer.","{A} is accused of treason and executed at dawn.",{ k: [0] }),

  // corte: más intrigas
  T("c",1,"Un bufón se burla de {A} en pleno banquete y toda la corte ríe.","A jester mocks {A} in the middle of a feast and the whole court laughs.",{ fx: (X, a) => X.stat(a, "diplo", -5) }),
  T("c",2,"{A} manda interceptar las cartas de {hB}.","{A} has {hB}'s letters intercepted.",{ req: (X, a, b) => !same(X, a, b), fx: (X, a, b) => { X.stat(a, "diplo", 4); X.add(b, a, -15); } }),
  T("c",1,"{A} organiza una cacería real y vuelve con un jabalí enorme.","{A} holds a royal hunt and comes back with a huge boar.",{ xp: [0], fx: (X, a) => { X.stat(a, "wealth", -5); X.stat(a, "diplo", 6); } }),
  T("c",1,"Un incendio arrasa los graneros de {hA}.","A fire destroys {hA}'s granaries.",{ fx: (X, a) => X.stat(a, "wealth", -15) }),
  T("c",1,"{A} desenmascara a un traidor dentro de {hA}.","{A} unmasks a traitor inside {hA}.",{ xp: [0], fx: (X, a) => X.stat(a, "diplo", 8) }),
  T("c",1,"{A} compra el favor del Gran Maestre.","{A} buys the Grand Maester's favour.",{ req: (X, a) => X.H(a).wealth >= 12, fx: (X, a) => { X.stat(a, "wealth", -10); X.stat(a, "diplo", 10); } }),
  T("c",2,"{A} reta a {B} a un duelo de honor y le vence.","{A} challenges {B} to an honour duel and wins.",{ k: [1], by: [0], req: (X, a, b) => !ally(X, a, b) && !same(X, a, b) }),
  T("c",2,"{A} y {B} se casan en secreto.","{A} and {B} marry in secret.",{ kind: "ally", req: (X, a, b) => X.compat(a, b) && X.single(a) && X.single(b) && X.rel(a, b) >= 25,
    fx: (X, a, b) => { X.couple(a, b); X.mem(a, "love", { b }); X.mem(b, "love", { b: a }); if (none(X, a, b)) X.setHs(a, b, "ally"); } }),
  T("c",1,"{A} encarga una nueva espada a los mejores herreros de {hA}.","{A} commissions a new sword from {hA}'s finest smiths.",{ xp: [0], req: (X, a) => X.H(a).wealth >= 10, fx: (X, a) => X.stat(a, "wealth", -8) }),
  T("c",2,"Los rumores de {A} manchan la reputación de {hB}.","{A}'s rumours stain {hB}'s reputation.",{ req: (X, a, b) => !same(X, a, b), fx: (X, a, b) => X.stat(b, "diplo", -10) }),
  T("c",1,"Llegan refugiados a {hA} y {A} decide acogerlos.","Refugees arrive at {hA} and {A} takes them in.",{ fx: (X, a) => { X.stat(a, "army", 6); X.stat(a, "wealth", -6); X.stat(a, "diplo", 5); } }),
  // ======== LA CAMPAÑA: guerra ========
  T("w",2,"{A} gana una escaramuza contra {hB} sin perder un solo hombre.","{A} wins a skirmish against {hB} without losing a single soldier.",
    { w: 1.5, xp: [0], req: war, fx: (X, a, b) => { X.stat(a, "army", 4); X.stat(b, "army", -10); } }),
  T("w",2,"{A} saquea las tierras de {hB}.","{A} raids {hB}'s lands.",
    { w: 1.5, req: war, fx: (X, a, b) => { X.stat(a, "wealth", 15); X.stat(b, "wealth", -15); } }),
  T("w",2,"{A} y {B} luchan codo con codo: {hA} y {hB} son aliadas.","{A} and {B} fight side by side: {hA} and {hB} are allies.",
    { xp: [0, 1], req: ally, fx: (X, a, b) => X.both(a, b, 20) }),
  T("w",2,"{A} pide ayuda a {hB}, su aliada, y llegan refuerzos.","{A} asks {hB}, {A:their} ally, for help, and reinforcements arrive.",
    { req: ally, fx: (X, a, b) => { X.stat(a, "army", 12); X.stat(b, "army", -6); X.add(a, b, 15); } }),
  T("w",1,"{A} fortifica las murallas de {hA}.","{A} fortifies {hA}'s walls.",{ req: (X, a) => X.H(a).wealth >= 8, fx: (X, a) => { X.stat(a, "army", 8); X.stat(a, "wealth", -8); } }),
  T("w",1,"{A} reúne un ejército en las colinas.","{A} gathers an army in the hills.",{ fx: (X, a) => X.stat(a, "army", 10) }),
  T("w",1,"{A} cruza el paso de montaña con sus jinetes.","{A} crosses the mountain pass with {A:their} riders.",{ xp: [0] }),
  T("w",1,"{A} vuelve de la batalla con una herida fea.","{A} comes back from battle with a nasty wound.",{ wound: [0] }),
  T("c",1,"Los maestres curan las heridas de {A}.","The maesters heal {A}'s wounds.",{ needWound: true, heal: [0], w: 2 }),
  T("c",1,"La herida de {A} empeora y {A} muere en su lecho.","{A}'s wound worsens and {A} dies in bed.",{ needWound: true, k: [0] }),
  T("w",2,"{A} reconoce a {B}, herid{B:o}, entre los soldados enemigos y acaba con {B:el}.","{A} spots the wounded {B} among the enemy soldiers and finishes {B:them} off.",{ k: [1], by: [0], req: (X, a, b) => X.wounded(b) && war(X, a, b), w: 2 }),
  T("w",1,"{A} pierde un castillo, pero salva la vida.","{A} loses a castle but keeps {A:their} life.",{ fx: (X, a) => { X.stat(a, "wealth", -10); X.stat(a, "army", -5); } }),
  T("w",2,"{A} y {B} levantan el asedio y se retiran.","{A} and {B} lift the siege and retreat.",{ side: true }),
  T("w",1,"{A} se retira a tiempo y salva a sus tropas.","{A} retreats in time and saves {A:their} troops.",{ fx: (X, a) => X.stat(a, "army", 3) }),
  T("w",2,"{A} envenena los pozos del campamento de {hB}.","{A} poisons the wells of {hB}'s camp.",{ req: war, fx: (X, a, b) => X.stat(b, "army", -12) }),
  T("w",1,"{A} construye máquinas de asedio con el oro de {hA}.","{A} builds siege engines with {hA}'s gold.",{ req: (X, a) => X.H(a).wealth >= 15, fx: (X, a) => { X.stat(a, "wealth", -15); X.stat(a, "army", 15); } }),
  T("w",1,"Una tormenta hunde parte de la flota de {hA}.","A storm sinks part of {hA}'s fleet.",{ fx: (X, a) => X.stat(a, "army", -10) }),
  T("w",2,"{A} captura a {B} y pide un rescate a {hB}.","{A} captures {B} and demands a ransom from {hB}.",{ req: war, wound: [1], fx: (X, a, b) => { X.stat(a, "wealth", 20); X.stat(b, "wealth", -20); X.add(b, a, -40); } }),
  T("w",1,"{A} pasa la noche en vela antes de la batalla.","{A} lies awake all night before the battle."),
  T("w",2,"{A} cae prisioner{A:o} de {B}, que ordena ejecutarl{A:o} al amanecer.","{A} is captured by {B}, who orders {A:their} execution at dawn.",{ k: [0], by: [1], req: (X, a, b) => war(X, b, a) }),
  // campaña: con muerte
  T("w",2,"Batalla entre {hA} y {hB}: {A} vence a {B} en el campo.","Battle between {hA} and {hB}: {A} defeats {B} on the field.",
    { w: 3, k: [1], by: [0], req: war, fx: (X, a, b) => { X.stat(b, "army", -14); X.stat(a, "army", -4); } }),
  T("w",2,"{A} lidera una carga que arrolla a {B} y sus hombres.","{A} leads a charge that crushes {B} and {B:their} men.",
    { w: 2, k: [1], by: [0], req: war, fx: (X, a, b) => X.stat(b, "army", -12) }),
  T("w",2,"Asedio: {A} toma el castillo de {B} y se queda con su oro.","Siege: {A} takes {B}'s castle and its gold.",
    { w: 2, k: [1], by: [0], req: war, fx: (X, a, b) => { X.stat(a, "wealth", 15); X.stat(b, "wealth", -20); } }),
  T("w",2,"{A} derrota a {B} en un duelo frente a los dos ejércitos.","{A} defeats {B} in single combat before both armies.",{ k: [1], by: [0], req: war }),
  T("w",3,"{A} y {B} aplastan a las tropas de {C} en el vado.","{A} and {B} crush {C}'s troops at the ford.",{ k: [2], by: [0, 1], side: [[0, 1]] }),
  T("w",1,"{A} cae en la carga de caballería.","{A} falls in the cavalry charge.",{ k: [0] }),
  T("w",2,"{A} quema la flota de {B}. No hay supervivientes.","{A} burns {B}'s fleet. There are no survivors.",{ k: [1], by: [0], req: war }),
  T("w",2,"{A} se rinde ante {B}, que no tiene piedad.","{A} surrenders to {B}, who shows no mercy.",{ k: [0], by: [1], req: war }),
  T("w",1,"Una flecha perdida alcanza a {A} durante el asedio.","A stray arrow finds {A} during the siege.",{ k: [0] }),
  T("w",2,"{A} rompe su pacto en plena batalla y acaba con {B}.","{A} breaks {A:their} pact mid-battle and cuts down {B}.",{ k: [1], by: [0], same: true }),

  // ======== LA BODA ========
  T("b",2,"{A} baila con {B} mientras suena la música.","{A} dances with {B} as the music plays."),
  T("b",2,"{A} y {B} brindan por una alianza entre {hA} y {hB}.","{A} and {B} toast to an alliance between {hA} and {hB}.",
    { kind: "ally", req: (X, a, b) => none(X, a, b), fx: (X, a, b) => X.setHs(a, b, "ally") }),
  T("b",1,"{A} desconfía y abandona el banquete antes de tiempo.","{A} grows suspicious and leaves the feast early."),
  T("b",2,"Las puertas se cierran: {A} acaba con {B} en mitad del banquete.","The doors shut: {A} cuts down {B} in the middle of the feast.",{ k: [1], by: [0] }),
  T("b",4,"{A}, {B} y {C} salen vivos del salón. {D}, no.","{A}, {B} and {C} leave the hall alive. {D} does not.",{ k: [3], by: [0, 1, 2], side: [[0, 1], [0, 2]] }),
  T("b",1,"{A} bebe del vino equivocado.","{A} drinks the wrong wine.",{ k: [0] }),
  // ---- poco probables y más muertes ----
  T("c",1,"Un cometa cruza el cielo. Los sacerdotes dicen que {hA} está bendecida.","A comet crosses the sky. The priests say {hA} is blessed.",{ w: 0.3, fx: (X, a) => { X.stat(a, "diplo", 12); X.stat(a, "army", 8); } }),
  T("c",1,"{A} descubre que es hij{A:o} bastard{A:o} de otra casa. Nadie en {hA} vuelve a mirarle igual.","{A} discovers {A:they} is the bastard child of another house. No one in {hA} looks at {A:them} the same way.",{ w: 0.3, fx: (X, a) => X.stat(a, "diplo", -10) }),
  T("c",1,"Un dragón se posa en las murallas de {hA}, mira a {A} y se va.","A dragon lands on {hA}'s walls, stares at {A} and flies off.",{ w: 0.2, fx: (X, a) => { X.lv(a, 2); X.stat(a, "diplo", 10); } }),
  T("c",1,"Un dragón se posa en las murallas de {hA}. {A} no sobrevive al encuentro.","A dragon lands on {hA}'s walls. {A} doesn't survive the encounter.",{ w: 0.15, k: [0] }),
  T("c",1,"{A} encuentra una mina de oro bajo el castillo de {hA}.","{A} finds a gold mine under {hA}'s castle.",{ w: 0.3, fx: (X, a) => X.stat(a, "wealth", 30) }),
  T("c",1,"La peste llega a {hA}. {A} es de los primeros en caer.","The plague reaches {hA}. {A} is among the first to fall.",{ w: 0.5, k: [0], fx: (X, a) => X.stat(a, "army", -15) }),
  T("c",2,"{A} reta a {B} a un juicio por combate y gana.","{A} demands trial by combat against {B} and wins.",{ k: [1], by: [0], xp: [0] }),
  T("c",2,"{A} envenena la copa de {B} en pleno consejo.","{A} poisons {B}'s cup in the middle of the council.",{ k: [1], by: [0] }),
  T("c",2,"{A} contrata a un asesino sin rostro para acabar con {B}.","{A} hires a faceless assassin to kill {B}.",{ k: [1], by: [0], req: (X, a) => X.H(a).wealth >= 30, fx: (X, a) => X.stat(a, "wealth", -20) }),
  T("c",1,"{A} se cae del caballo durante una cacería y no se levanta.","{A} falls from {A:their} horse during a hunt and doesn't get up.",{ k: [0] }),
  T("w",2,"{A} lidera una carga suicida que atraviesa las líneas de {hB} y acaba con {B}.","{A} leads a suicide charge through {hB}'s lines and cuts down {B}.",{ k: [1], by: [0], xp: [0] }),
  T("w",2,"{A} incendia el campamento de {hB} por la noche. {B} muere entre las llamas.","{A} sets {hB}'s camp ablaze at night. {B} dies in the flames.",{ k: [1], by: [0], fx: (X, a, b) => X.stat(b, "army", -12) }),
  T("w",1,"{A} se ahoga cruzando el río con su armadura.","{A} drowns crossing the river in full armor.",{ k: [0] }),
  T("w",2,"Una flecha perdida de {A} alcanza a {B} en el único hueco de su armadura.","A stray arrow from {A} hits {B} in the only gap in {B:their} armor.",{ k: [1], by: [0], w: 0.6 }),
  T("w",2,"{A} y {B} se desafían en el campo de batalla. Los ejércitos se detienen para mirar. Gana {A}.","{A} and {B} challenge each other on the battlefield. Both armies stop to watch. {A} wins.",{ k: [1], by: [0], xp: [0], w: 1.2 }),
  T("b",2,"{A} se levanta en mitad de la boda y declara su amor por {B}. Nadie sabe dónde mirar.","{A} stands up mid-wedding and declares {A:their} love for {B}. No one knows where to look.",{ w: 0.4 }),
  // ---- más intrigas ----
  T("c",1,"{A} organiza un torneo en honor de {hA}. Media corte acude.","{A} holds a tournament in honor of {hA}. Half the court attends.",{ fx: (X, a) => { X.stat(a, "diplo", 8); X.stat(a, "wealth", -8); } }),
  T("c",2,"{A} gana el torneo derribando a {B} en la última justa.","{A} wins the tournament by unhorsing {B} in the final joust.",{ xp: [0], fx: (X, a, b) => X.add(b, a, -15) }),
  T("c",2,"{A} muere en el torneo: la lanza de {B} atraviesa su escudo.","{A} dies in the tournament: {B}'s lance pierces {A:their} shield.",{ k: [0], by: [1], w: 0.6 }),
  T("c",2,"{A} intercepta una carta secreta de {B}. Ahora sabe demasiado.","{A} intercepts a secret letter from {B}. Now {A:they} knows too much.",{ xp: [0], fx: (X, a, b) => X.add(b, a, -20) }),
  T("c",2,"{A} chantajea a {B} con sus secretos y le saca una fortuna.","{A} blackmails {B} with {B:their} secrets and squeezes out a fortune.",{ fx: (X, a, b) => { X.stat(a, "wealth", 15); X.stat(b, "wealth", -15); X.add(b, a, -40); } }),
  T("c",1,"{A} compra mercenarios para {hA}.","{A} hires mercenaries for {hA}.",{ req: (X, a) => X.H(a).wealth >= 25, fx: (X, a) => { X.stat(a, "wealth", -18); X.stat(a, "army", 18); } }),
  T("c",1,"Un mal invierno vacía los graneros de {hA}.","A harsh winter empties {hA}'s granaries.",{ fx: (X, a) => { X.stat(a, "wealth", -12); X.stat(a, "army", -6); } }),
  T("c",1,"{A} descubre a un espía en su propia casa y lo cuelga en la muralla.","{A} uncovers a spy in {A:their} own house and hangs him from the walls.",{ xp: [0], fx: (X, a) => X.stat(a, "diplo", -4) }),
  T("c",2,"{A} desafía a {B} a duelo por una ofensa a su familia. {B} cae.","{A} challenges {B} to a duel over an insult to the family. {B} falls.",{ k: [1], by: [0] }),
  T("c",2,"{A} empuja a {B} desde lo alto de la torre.","{A} pushes {B} from the top of the tower.",{ k: [1], by: [0], w: 0.7 }),
  T("c",1,"{A} desaparece en mitad de la noche. Solo encuentran su capa en el río.","{A} vanishes in the night. Only {A:their} cloak is found in the river.",{ k: [0], w: 0.6 }),
  T("w",1,"{A} encuentra un vado secreto y {hA} cruza el río sin pérdidas.","{A} finds a secret ford and {hA} crosses the river without losses.",{ xp: [0], fx: (X, a) => X.stat(a, "army", 6) }),
  T("w",2,"{A} y {B} cabalgan juntos en la vanguardia y rompen las líneas enemigas.","{A} and {B} ride together in the vanguard and break the enemy lines.",{ side: [[0, 1]], xp: [0, 1], fx: (X, a, b) => X.both(a, b, 12) }),
  T("w",2,"{A} perdona la vida a {B} en el campo de batalla. {B} no lo olvidará.","{A} spares {B}'s life on the battlefield. {B} won't forget it.",{ fx: (X, a, b) => { X.add(b, a, 45); X.mem(b, "saved", { b: a }); } }),
  T("w",2,"{A} cae en una emboscada de {B} en el paso de montaña.","{A} falls into {B}'s ambush in the mountain pass.",{ k: [0], by: [1] }),
  T("w",1,"El caballo de {A} se desboca y le arrastra lejos del combate.","{A}'s horse bolts and drags {A:them} away from the fight.",{ wound: [0] }),
  // ---- cómicos y muertes estúpidas ----
  T("c",1,"{A} se queda dormid{A:o} en pleno consejo y ronca. Nadie se atreve a despertarle.","{A} falls asleep in the middle of the council and snores. Nobody dares wake {A:them}.",{kind:"comic"}),
  T("c",2,"{A} confunde a {B} con un criado y le pide más vino. {B} no lo olvidará.","{A} mistakes {B} for a servant and asks for more wine. {B} won't forget it.",{kind:"comic",fx:(X,a,b)=>X.add(b,a,-20)}),
  T("c",1,"El bufón de {hA} imita a {A} delante de toda la corte. Es muy buena imitación.","{hA}'s jester impersonates {A} in front of the whole court. It's a very good impression.",{kind:"comic",fx:(X,a)=>X.stat(a,"diplo",-3)}),
  T("c",1,"{A} intenta impresionar en el banquete partiendo un cerdo de un tajo. Se le escapa la espada.","{A} tries to impress at the feast by splitting a pig in one stroke. The sword slips out of {A:their} hand.",{kind:"comic"}),
  T("c",1,"{A} se atraganta con un hueso de pollo en el banquete.","{A} chokes on a chicken bone at the feast.",{k:[0],kind:"stupid",w:0.5}),
  T("c",1,"{A} intenta montar el caballo más salvaje del reino para presumir.","{A} tries to ride the wildest horse in the realm to show off.",{k:[0],kind:"stupid",w:0.5}),
  T("c",1,"{A} se cae por las escaleras del castillo cargando un barril de vino.","{A} falls down the castle stairs carrying a barrel of wine.",{k:[0],kind:"stupid",w:0.5}),
  T("w",1,"{A} carga contra el enemigo… en la dirección equivocada.","{A} charges at the enemy… in the wrong direction.",{kind:"comic"}),
  T("w",1,"{A} se pone la armadura al revés antes de la batalla y no ve nada.","{A} puts {A:their} armor on backwards before the battle and can't see a thing.",{k:[0],kind:"stupid",w:0.4}),
  // ---- tanda nueva: corte, guerra y bodas ----
  T("c",2,"{A} y {B} negocian en secreto un matrimonio entre sus casas.","{A} and {B} secretly negotiate a marriage between their houses.",{ req: (X, a, b) => !X.sameSide(a, b) && X.hs(a, b) !== "war", fx: (X, a, b) => { X.both(a, b, 15); X.stat(a, "diplo", 4); X.stat(b, "diplo", 4); } }),
  T("c",1,"{A} organiza una cacería real. Media corte le debe un favor.","{A} hosts a royal hunt. Half the court owes {A:them} a favor.",{ xp: [0], fx: (X, a) => { X.stat(a, "diplo", 6); X.stat(a, "wealth", -5); } }),
  T("c",1,"{A} encarga una espada del mejor acero. Cuesta una fortuna.","{A} commissions a sword of fine steel. It costs a fortune.",{ req: (X, a) => X.H(a).wealth >= 20, xp: [0], fx: (X, a) => X.stat(a, "wealth", -12) }),
  T("c",1,"Los maestres de {hA} descubren una vieja profecía sobre {A}.","{hA}'s maesters uncover an old prophecy about {A}.",{ xp: [0], fx: (X, a) => X.stat(a, "diplo", 5) }),
  T("c",2,"{A} sorprende a {B} leyendo su correspondencia.","{A} catches {B} reading {A:their} letters.",{ fx: (X, a, b) => { X.add(a, b, -30); } }),
  T("c",2,"{A} paga las deudas de {hB} a cambio de su lealtad.","{A} pays {hB}'s debts in exchange for loyalty.",{ req: (X, a, b) => X.H(a).wealth >= 30 && X.H(b).wealth < 30 && X.hs(a, b) !== "war", fx: (X, a, b) => { X.stat(a, "wealth", -15); X.stat(b, "wealth", 15); X.setHs(a, b, "ally"); } }),
  T("c",2,"{A} acusa a {B} de traición ante la corte. Nadie le cree.","{A} accuses {B} of treason before the court. No one believes it.",{ fx: (X, a, b) => { X.stat(a, "diplo", -6); X.add(b, a, -35); } }),
  T("c",2,"{A} acusa a {B} de traición ante la corte. {B} acaba en la mazmorra y muere allí.","{A} accuses {B} of treason before the court. {B} ends up in the dungeon and dies there.",{ k: [1], by: [0], w: 0.5, req: (X, a, b) => X.H(a).diplo > X.H(b).diplo }),
  T("c",1,"{A} perdona a un ladrón en lugar de ahorcarlo. El pueblo le adora.","{A} pardons a thief instead of hanging him. The people adore {A:them}.",{ fx: (X, a) => X.stat(a, "diplo", 7) }),
  T("c",1,"{A} sube los impuestos de {hA}. Las arcas se llenan, el pueblo murmura.","{A} raises {hA}'s taxes. The coffers fill, the people grumble.",{ fx: (X, a) => { X.stat(a, "wealth", 12); X.stat(a, "diplo", -6); } }),
  T("c",2,"{A} reta a {B} a un juicio por combate y pierde.","{A} demands trial by combat against {B} and loses.",{ k: [0], by: [1], w: 0.6 }),
  T("c",2,"{A} envía a {B} un barril de vino envenenado como regalo de paz.","{A} sends {B} a barrel of poisoned wine as a peace gift.",{ k: [1], by: [0], w: 0.6, req: (X, a, b) => X.hs(a, b) === "war" }),
  T("w",2,"{A} hace prisionero a {B} y pide un rescate a {hB}.","{A} takes {B} prisoner and demands a ransom from {hB}.",{ req: (X, a, b) => X.hs(a, b) === "war", fx: (X, a, b) => { X.stat(a, "wealth", 15); X.stat(b, "wealth", -15); X.add(b, a, -30); } }),
  T("w",2,"{A} y {B} libran un duelo singular para evitar una batalla. Gana {A}.","{A} and {B} fight a single combat to avoid a battle. {A} wins.",{ k: [1], by: [0], xp: [0], req: (X, a, b) => X.hs(a, b) === "war" }),
  T("w",1,"{A} pasa el invierno en campaña. Sus hombres le adoran.","{A} spends the winter on campaign. The soldiers adore {A:them}.",{ xp: [0], fx: (X, a) => X.stat(a, "army", 6) }),
  T("w",1,"La disentería se extiende por el campamento de {hA}.","Dysentery spreads through {hA}'s camp.",{ fx: (X, a) => X.stat(a, "army", -9) }),
  T("w",2,"{A} cambia de bando en mitad de la batalla y se une a {hB}.","{A} switches sides mid-battle and joins {hB}.",{ w: 0.4, req: (X, a, b) => X.has(a, "treacherous") && !X.sameSide(a, b), fx: (X, a, b) => { X.stat(a, "army", -10); X.stat(b, "army", 10); X.add(b, a, 20); } }),
  T("w",2,"{A} intercepta los suministros de {hB}. Sus soldados pasan hambre.","{A} intercepts {hB}'s supplies. Their soldiers go hungry.",{ req: (X, a, b) => X.hs(a, b) === "war", fx: (X, a, b) => { X.stat(b, "army", -8); X.stat(a, "wealth", 6); } }),
  T("b",2,"{A} y {B} se juran amor eterno durante la boda… de otros.","{A} and {B} swear eternal love during the wedding… someone else's.",{ fx: (X, a, b) => X.both(a, b, 25) }),
  T("b",1,"{A} se emborracha en la boda y desvela los secretos de {hA}.","{A} gets drunk at the wedding and spills {hA}'s secrets.",{ kind: "comic", fx: (X, a) => X.stat(a, "diplo", -8) }),
  T("b",2,"Los músicos dejan de tocar. {A} saca un puñal y apuñala a {B}.","The musicians stop playing. {A} pulls a dagger and stabs {B}.",{ k: [1], by: [0], w: 0.7 }),
  T("b",3,"{A} pide la mano de {B} delante de todos. {C} se levanta y se va.","{A} asks for {B}'s hand in front of everyone. {C} stands up and leaves.",{ fx: (X, a, b, c) => { X.both(a, b, 25); X.add(c, a, -25); } })
];

export const casas = {
  id: "casas",
  T: EVENTS,
  houses: true,
  ramp: 0.04,
  sizes: [2, 3, 4, 5, 6],
  defSize: 3,
  minGroups: 2,
  color: "#d8344d",
  name: L("Guerra de Casas", "War of Houses"),
  desc: L("Cada casa con su castillo en un reino al azar: ejércitos que marchan, asedios, pactos, traiciones y el Invierno que avanza, por el Trono de Ceniza.", "Each house with its castle in a random realm: marching armies, sieges, pacts, betrayals and the advancing Winter, for the Ash Throne."),
  sizeLabel: L("Miembros por casa", "Members per house"),
  groupName: (g, names) => {
    const n = (names && names[g]) || HOUSES[g % HOUSES.length];
    return L(`Casa ${n}`, `House ${n}`);
  },
  phases(r) {
    const s = SEASONS[(r - 1) % 4], y = Math.ceil(r / 4);
    if (r === 3) return [{ id: "b", l: 0.5, t: L("La boda", "The Wedding"), recap: true }];
    return [
      { id: "c", l: 0.14, t: L(`La corte · ${s[0]}, año ${y}`, `The court · ${s[1]}, year ${y}`) },
      { id: "w", l: 0.34, t: L(`Campaña · ${s[0]}, año ${y}`, `Campaign · ${s[1]}, year ${y}`), recap: true }
    ];
  },
  over: (alive) => new Set(alive.map((p) => p.g)).size <= 1,
  warText: [
    L("{A}, de {hA}, declara la guerra a {hB}. {B} recoge el guante.", "{A} of {hA} declares war on {hB}. {B} accepts the challenge."),
    L("Una ofensa en la corte basta: {hA} y {hB} entran en guerra.", "One insult at court is enough: {hA} and {hB} go to war."),
    L("{A} reclama las tierras de {hB} y moviliza a su ejército. {B} no piensa ceder.", "{A} claims {hB}'s lands and mobilizes the army. {B} won't give in.")
  ],
  allyText: [
    L("{A} y {B} firman un pacto: {hA} y {hB} son ahora aliadas.", "{A} and {B} sign a pact: {hA} and {hB} are now allies."),
    L("Un matrimonio concertado une a {hA} y {hB}. {A} y {B} sellan la alianza.", "An arranged marriage binds {hA} and {hB}. {A} and {B} seal the alliance.")
  ],
  ruptureText: L("Sin enemigos comunes, {A} rompe la alianza de {hA} con {hB}.", "With no common enemy left, {A} breaks {hA}'s alliance with {hB}."),
  recap: L("Llegan los cuervos con noticias", "Ravens arrive with news"),
  win: L("{hA} gana la guerra", "{hA} wins the war"),
  winSub: L("{A} se sienta en el Trono de Ceniza.", "{A} takes the Ash Throne."),
  deathSfx: "bell"
};

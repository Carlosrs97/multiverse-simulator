# Multiverse Simulator

**ES** · Mete a tus amigos en otro universo y mira quién sobrevive. Añades a los participantes (con foto si quieres), los repartes en grupos y la historia se escribe sola, evento a evento, con animaciones y sonidos, hasta que solo queda uno.

**EN** · Drop your friends into another universe and see who survives. Add participants (with photos if you like), split them into groups and the story writes itself, event by event, with animations and sound, until only one is left.

## Anuncios

La web está preparada para Google AdSense (huecos de anuncio, política de privacidad, aviso de consentimiento, SEO, `ads.txt`). Los pasos para activarla están en [MONETIZACION.md](MONETIZACION.md).

## Universos / Universes

| Modo | Mode | Cómo se gana / How to win |
|---|---|---|
| **La Arena** | **The Arena** | Con 1 tributo por distrito, gana el último superviviente. Con 2 o más, los distritos son **equipos**: nadie traiciona a los suyos, los distritos pactan, rompen pactos, se declaran la guerra y traman contra otros, y gana el último distrito en pie. Cada tributo tiene inventario y alianzas personales. / With 1 tribute per district, last one standing wins. With 2+, districts are teams that never betray their own, make pacts, feuds and plots; the last district standing wins. |
| **Guerra de Casas** | **War of Houses** | Última casa en pie; gobierna su miembro con más bajas. Cada casa tiene ejército, riqueza y diplomacia; entre casas hay guerras, alianzas y tratados de paz. / Last house standing. Houses have army, wealth and diplomacy, and wage war, ally or make peace. |

| **Mapa abierto** *(experimental)* | **Open Map** *(experimental)* | Mapa nuevo en cada partida con zonas de distinto bioma (bosque, lago, montaña, ruinas, desierto, cuevas…), dibujadas con su paisaje, con más de 50 eventos propios de cada sitio, tumbas donde cae la gente y el próximo cierre de la tormenta marcado. Cada uno tiene su ubicación y solo interactúa con quien está en su zona; la gente se mueve cada fase (los aliados juntos), una tormenta se va cerrando y empuja a todos al mismo sitio, se levantan bases que protegen y pueden ser destruidas, y en vez de eventos fijos hay eventos globales al azar (meteoritos, niebla tóxica, ola de calor, lluvia, suministros, terremotos, bestias). / A new map every game: biome zones, positions, proximity-only interactions, movement, a closing storm, bases and random global events. |

En todos los universos / In every universe:

- **Relaciones con memoria**: afinidad entre cada par de participantes, amistades, rencores, parejas, celos, rupturas, venganzas (que pueden salir mal) y duelos por los caídos.
- **Coherencia narrativa**: quien aparece "en el mismo campamento" tiene que estar aliado, quien mata en equipo queda aliado, nadie ataca a su pareja ni a su bando salvo en una traición, y las casas aliadas no se matan entre sí. **Estado físico**: las heridas se acumulan (hasta 3) y empeoran si no se tratan; en la Arena además suben el **hambre** y la **sed** cada fase si no comen ni beben (cantimplora, comida, manantiales, patrocinadores, compartir con aliados). Aliados, compañeros y amigos comparten agua, comida y botiquín. Cuanto peor es el estado (Bien → Tocado → Grave → Crítico), peor se pelea y más fácil es morir, incluso de sed, hambre o desangrado. Se puede desactivar en Ajustes. Al empezar cada fase, un **narrador** resume cómo va la historia.
- **Estado de ánimo**: perder a la pareja lo hunde mucho, perder a un amigo o aliado también; estar junto a amigos, pareja o aliados lo levanta, y la soledad, el hambre y las heridas lo bajan. Con el ánimo bajo se pelea peor; al límite, alguien cercano puede sostener a quien lo está pasando mal, y si no hay nadie puede dejar de luchar (se puede desactivar en Ajustes).
- **Nivel de habilidad** (1-10) que sube al ganar combates, entrenar o enseñar a otros, y que decide quién gana los duelos.
- **15 objetos con usos claros**: cuchillo, lanza, arco y hacha suman fuerza en los combates; el escudo para un golpe mortal y se rompe; los prismáticos avisan de emboscadas; el botiquín cura heridas; cantimplora y comida quitan sed y hambre; la cuerda sirve para trampas y trepar; la antorcha para explorar cuevas y espantar bestias; el saco de dormir protege del frío; el veneno, la bengala y los explosivos tienen sus propios eventos. Cada evento muestra qué objeto se usa, y al pasar el cursor por un objeto se ve para qué sirve.
- **Rasgos de personalidad** (1 o 2 por persona, elegidos o al azar): amable, agresivo, carismático, romántico, rencoroso, traicionero, leal, astuto, fuerte, cobarde, afortunado, torpe, ambicioso y sabio. Cambian con quién hace amistades, si traiciona o se venga, quién gana los duelos y quién se libra de la muerte. Se definen en `js/traits.js` y el motor los lee donde pone «rasgo».
- **Género** de cada participante (hombre, mujer, neutro) para que los textos concuerden y para el ajuste de romance.

## Funciones / Features

- Español e inglés, con cambio de idioma en mitad de la partida.
- Editor visual: tarjetas con nombre y foto, tamaño de grupo configurable, nombres de casa editables, pegar una lista.
- Reproducción evento a evento (botón, barra espaciadora, flecha → o tocar la historia), modo automático, saltar fase, ir al final.
- Panel lateral con dos pestañas: participantes (nivel, inventario, pareja, bajas y recuerdos al tocarlos) y relaciones (parejas, amistades, rencores, guerras y alianzas entre casas).
- **Finales épicos**: cuando quedan dos bandos y poca gente, la partida se decide en un duelo final por golpes (con presentación según su historia, uso de objetos, remontadas y golpe final) o en una batalla final por equipos. Si los dos últimos son pareja: sacrificio, traición o duelo entre lágrimas.
- **Triángulos amorosos**: enamoramientos secretos, romances a escondidas, infidelidades descubiertas, elegir entre dos, celos que acaban en muerte. Y eventos poco probables que de vez en cuando lo cambian todo.
- **Mapa a medida**: de 3×3 casillas para pocas personas a 9×7 para partidas enormes.
- **Recursos acumulables**: agua y comida se encuentran con facilidad (más en lagos, bosques o desde la base), se guardan hasta 4 de cada y las alianzas y equipos los reparten entre sí.
- **Bases que protegen**: quien está en su base casi siempre sobrevive a catástrofes y peligros del entorno, descansa, se cura y tiende a quedarse varios días.
- **Momentos cómicos y muertes absurdas** en todos los universos.
- **Historias de varios días** (`js/modes/arcs.js`): enfermedades que empeoran y se contagian (fiebre, gripe, infección, tos negra, peste…) y se curan con botiquín o con alguien que cuide al enfermo; celos que acaban en reconciliación, pelea, ruptura o asesinato; rivalidades que terminan en duelo; maestros que entrenan a un aprendiz; piernas heridas, delirios, traidores dentro de la alianza, gente que se pierde, maldiciones cómicas y conspiraciones en la corte. Cada una tiene varios finales posibles y se ve en la ficha del personaje mientras dura.
- **Las parejas funcionan como aliados**: comparten agua y comida, se mueven juntas y se defienden. Si alguien va a por uno, su pareja o un aliado cercano puede plantarse delante, salvarle o morir en su lugar.
- **Estrategias propias** (`js/modes/companions.js`): según su personalidad, cada uno es Cazador, Escondido, Diplomático, Recolector, Explorador, Atrincherado, Oportunista o Domador. La estrategia decide adónde se mueve, qué hace y con quién se junta. Cuando la cosa se complica cambia de plan y lo cuenta: se esconde para curarse, sale a buscar comida o, al final, va a por todas. Se ve en su ficha.
- **Animales domesticables**: lobos, perros, halcones, caballos, osos, gatos, cuervos y jabalíes, según el terreno y el universo. Cazan, avisan de emboscadas, defienden a su dueño (y pueden morir haciéndolo), sirven para huir o animan. Si su dueño muere, los adopta su pareja o un aliado.
- **Criaturas mitológicas, rarísimas**: fénix (te devuelve a la vida), grifo, dragón (quema a tus enemigos), unicornio (cura) y ciervo blanco (guía hasta provisiones). Además hay encuentros salvajes: basilisco, sirena, espíritu del bosque, esfinge, gigante de piedra y, en el apocalipsis, un caminante gigantesco.
- **Objetos legendarios**, muy difíciles de encontrar: espada legendaria o katana, ballesta de repetición o escopeta, armadura o chaleco, capa de camuflaje, amuleto que te salva una vez, elixir y gafas de visión nocturna.
- **Personajes con vida interior** (`js/modes/life.js`): cada uno tiene algo que le gusta, un miedo, una manía y un objetivo personal (volver a casa, ser leyenda, proteger a alguien, encontrar el amor, vengar a alguien…). Ganan y pierden rasgos con lo vivido (Veterano, Héroe, Despiadado, Traumatizado, Superviviente, Valiente), sufren estrés si actúan contra su forma de ser, entran en pánico o en furia, y dicen unas últimas palabras.
- **Memoria y consecuencias**: secretos que otros descubren y usan para chantajear, delatar o callar a cambio de un favor; deudas de vida; juramentos de venganza; rumores; apodos («la Sanguinaria de Paso Helado», «el Matabestias»); armas con nombre que se heredan; funerales y herencias.
- **Mundo vivo**: tiempo distinto cada día (lluvia, niebla, ola de calor, nevada, tormenta eléctrica, vendaval, luna llena), que se ve sobre el mapa (lluvia que cae, nieve, bancos de niebla, calima, relámpagos, ráfagas, la luna y la noche) y trae sus propios eventos (riadas, espejismos, guerras de bolas de nieve, golpes de calor, árboles que caen…), un rasgo del mundo por partida (sequía, tierra fértil, luna roja, invierno eterno, tierra maldita…), lugares especiales en el mapa (templo, manantial curativo, torre del vigía, cámara del tesoro, altar maldito, búnker) y una bestia legendaria que recorre el mapa, se gana un nombre si mata y puede ser cazada.
- **Grupos y política**: las alianzas grandes se convierten en tribus con nombre y líder; hay golpes de mano, exilios, juicios por traición, treguas y trueques entre grupos. Además, en la Arena el público tiene favoritos y los patrocinadores mandan regalos; en Casas hay mercenarios, revueltas y consejeros; en Zombis, mordeduras ocultas, saqueadores y mensajes de radio.
- **Narrador y rejugabilidad**: narrador elegible (épico, cruel, caótico o tranquilo) que marca el ritmo; modificadores de partida; código de partida para repetirla exactamente; crónica final narrada; apuesta antes de empezar y 12 logros que se guardan entre partidas.
- **Mapas personalizados** (`js/mapeditor.js`): en el paso 1, "Crear mapa" abre un editor donde se elige el tamaño (hasta 10×8), se pinta el terreno arrastrando (o se dejan huecos vacíos) y se añaden detalles a cada zona: nombre, lugar especial, salidas, castillo de cada casa, punto donde se cierra la tormenta, guarida de la bestia, comunidad de supervivientes, recursos abundantes o escasos y zonas peligrosas. Los mapas se guardan en el navegador, se eligen en un desplegable y se comparten con un código.
- **Coherencia con el terreno y el tiempo**: cada evento se lee antes de elegirse; si habla de un río, de una cueva, de dunas o de un tejado, solo ocurre en ese terreno, y si habla de lluvia, nieve, niebla o calor, solo cuando hace ese tiempo (y es más probable ese día). Los sucesos globales del clima, como una ventisca, cambian el tiempo del día. Además hay eventos propios de cada terreno (bosque, pradera, lago, pantano, montaña, cuevas, desierto, ruinas, ciudad y barrios) y escaramuzas de las Casas según el terreno.
- **Podios al final**: más bajas, más amigos, más romances, más alianzas, ángel de la guarda, quién se libró más veces de la muerte, mejor buscador, más generoso, amigo de los animales, quién más ha crecido, más traicionero, payaso de la partida y trotamundos.
- **Sucesos insólitos**: eventos muy poco probables (meteoritos, eclipses, parientes perdidos, profecías, terremotos…) marcados con su propia etiqueta. Más eventos cómicos, absurdos y cotidianos en todos los modos (`js/modes/extra.js`).
- **Todos los modos se juegan sobre un mapa** generado al azar en cada partida. En las Casas, cada una tiene su castillo; la diplomacia llega por cuervo, pero las batallas solo ocurren si los ejércitos se encuentran; en guerra marchan hacia el enemigo y pueden sitiar castillos; y la boda reúne a todos en un mismo castillo.
- **Ánimo realista**: solo baja al perder a un amigo, pareja o aliado, o al pasar tiempo sin nadie cerca.
- **Más vida en el mapa**: la gente busca a sus amigos, quien comparte zona casi siempre interactúa y quien se asienta levanta bases por su cuenta.
- **Apocalipsis Zombi**: grupos de supervivientes en un mapa de ciudad, granjas, túneles y carreteras lleno de caminantes que deambulan hacia la gente y atacan. Quien muere puede levantarse como caminante si nadie destruye su cadáver o le da el golpe de gracia; una mordedura acaba transformándote salvo amputación a tiempo;.
- **La tormenta que cierra el mapa solo existe en la Arena.** En las Casas aprietan las guerras y en el Apocalipsis Zombi, los caminantes.
- **Territorios**: cada casa gobierna unas tierras alrededor de su castillo (zonas teñidas de su color). Dan rentas y tropas cada estación; se conquistan ocupándolas en guerra, se reclaman si no tienen señor, se venden, se entregan como dote o para firmar la paz, y se pierden por rebeliones.
- **Ejércitos y batallas**: cada casa tiene un estandarte en el mapa con la fuerza de su ejército, que marcha con los suyos. Si dos ejércitos en guerra coinciden, hay batalla: cuernos de guerra, choque, bajas, desbandadas, castillos que caen y tierras que cambian de manos.
- **Comunidades de supervivientes** en el Apocalipsis Zombi (comercio, refugio, expulsiones), cadáveres que se pueden quemar, inmunes muy raros y cada vez más caminantes con los días.
- **Las casas empiezan en paz**: cada estación puede estallar una guerra o firmarse un pacto.
- **Gráficas** (pestaña del panel): favoritos para ganar con su probabilidad y por qué (nivel, armas, objetos, salud, ánimo, aliados, bajas, rasgos, casa, zona), cómo han cambiado las probabilidades a lo largo de la partida, supervivientes por fase y quién lleva más bajas.
- **Mapa interactivo**: al pasar el ratón (o tocar) un jugador aparece al instante su ficha (equipo, zona, nivel, ánimo, salud, rasgos, pareja y objetos) y se resaltan los suyos; también hay ficha para zonas, bases y tumbas.
- Menú de ajustes: relaciones, memoria, romance (no / distinto género / libre), drama, letalidad, cómo se llevan al empezar y relaciones de partida (parejas, amigos, familia, rivales).
- **Cada universo cambia la página entera** (`css/themes.css`): la Arena es épica (negro y oro, letra romana, brasas, tambores de guerra); la Guerra de Casas es una crónica en pergamino sobre madera (letra gótica, capitulares, lacre rojo, trompetas y laúd); el Apocalipsis Zombi es un cartel de supervivencia (hormigón, cinta de peligro, luz que parpadea, latidos, gemidos y un zumbido de fondo). Cada universo suena además en su propio espacio (coliseo, catedral, calle vacía) y tiene sonidos para criaturas, domas, huidas y cambios de plan. Las fuentes se sirven desde la propia web (`fonts/`, licencia OFL).
- Efectos de sonido sintetizados con Web Audio (sin archivos), con botón para silenciar.
- Clasificación final y botón para copiar la historia entera.
- **Partidas guardadas**: guarda la configuración actual (participantes con foto, género y rasgos, universo, tamaño de grupo, nombres de casa y ajustes) con un nombre, y cárgala o bórrala cuando quieras. También se puede copiar como código (`MVS1:…`, sin fotos) para pasársela a otra persona, que la importa pegándola.
- Todo se guarda en el navegador (localStorage). Sin servidor, sin cuentas.

## Ejecutar en local / Run locally

Usa módulos ES, así que hay que servirlo por HTTP (abrir el `index.html` con doble clic no funciona):

```bash
# con Python
python -m http.server 8000
# o con Node
npx serve .
```

Luego abre <http://localhost:8000>.

## Publicar en GitHub Pages / Deploy to GitHub Pages

1. Sube el repositorio a GitHub.
2. En **Settings → Pages**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
3. En un par de minutos estará en `https://<tu-usuario>.github.io/multiverse-simulator/`.

## Estructura / Structure

```
index.html          Página y sprite de iconos
css/styles.css      Estilos (un color de acento por universo)
js/app.js           Interfaz: editor de participantes y reproductor
js/engine.js        Motor de simulación (sin DOM)
js/audio.js         Efectos de sonido con Web Audio
js/i18n.js          Textos ES / EN
js/traits.js        Rasgos de personalidad
js/modes/           Un archivo por universo, relations.js (eventos de relaciones comunes) e index.js (registro)
```

## Añadir un universo / Adding a universe

1. Copia `js/modes/arena.js` como `js/modes/<nuevo>.js`.
2. Escribe sus plantillas con `T(fases, nº de actores, texto ES, texto EN, opciones)`:
   - `{A}`, `{B}`, `{C}`, `{D}` son los participantes; `{hA}` es el grupo (casa) de `{A}`.
   - `k: [1]` = cae `{B}`; `by: [0]` = la baja es de `{A}`.
   - `get`, `need`, `use` = inventario · `al: "form" | "break"` = alianzas · `ally`, `same`, `diff`, `steal`, `hurt`.
   - `side: [[1, 2]]` = esos actores deben ser del mismo bando (o `side: true`, todos) · `wound`, `heal`, `needWound` = heridas.
   - `xp: [0]` = sube un nivel a `{A}` · `w` = peso (más alto, más frecuente) · `kind` = estilo de la tarjeta.
   - `req(X, a, b)` y `fx(X, a, b, c, ev)` = condiciones y efectos a medida (afinidad, casas, memoria…). Mira `js/modes/casas.js`.
   - Género en el texto: `{A:o}` → o/a/e · `{A:their}`, `{A:them}`, `{A:they}`, `{A:themselves}` en inglés.
3. Define `phases(ronda)`, `groupName`, `sizes` y los textos de victoria.
4. Regístralo en `js/modes/index.js` y añade su icono en `ICONS` de `js/app.js`.

## Narración con IA / AI narration

Ahora mismo los eventos salen de plantillas. Para generar eventos con IA **no pongas nunca una API key en el código del navegador**: en un repositorio público cualquiera podría copiarla. Lo correcto es un pequeño servidor intermedio (por ejemplo una Cloudflare Worker o una función de Vercel) que guarde la clave y limite el uso, y que la web llame a ese servidor.

## Aviso / Disclaimer

Proyecto independiente de fans. Los universos son originales y solo se inspiran en géneros populares; no tiene relación con ninguna saga, editorial ni estudio. Contiene violencia ficticia: recomendado a partir de 13 años.

## Licencia / License

[MIT](LICENSE)

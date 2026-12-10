# Monetización con anuncios (Google AdSense)

La web ya está preparada: solo falta tu cuenta de AdSense y tu ID de editor.
Mientras no pongas el ID, **no se carga nada de Google** (ni scripts, ni cookies, ni huecos vacíos).

## Lo que ya está hecho

- **Huecos de anuncio** etiquetados como "Publicidad", lejos de los botones (las normas de AdSense
  prohíben anuncios que se puedan pulsar sin querer):
  - Portada: debajo de la lista de participantes.
  - Partida: al final del panel lateral (solo en ordenador).
  - Resultado: debajo del ganador.
- **Política de privacidad y cookies** en `privacidad.html` (español e inglés), enlazada en el pie.
- **Botón "Gestionar cookies"** en el pie, que reabre el aviso de consentimiento de Google.
- **Contenido de texto en portada** (qué es, cómo se juega, preguntas frecuentes), que ayuda a que
  Google apruebe el sitio y a posicionarlo.
- **SEO y redes**: título y descripción, Open Graph y Twitter (imagen `img/og.png`), datos
  estructurados, `robots.txt`, `sitemap.xml` e icono.
- **`ads.txt`** de plantilla.
- Todo el código de anuncios está en `js/ads.js`.

## Lo que tienes que hacer tú

### 1. Dominio propio (necesario)
AdSense ya **solo admite dominios** (tipo `multiversesimulator.com`) y el archivo `ads.txt` tiene que
estar en la **raíz** del dominio. Con la dirección actual (`carlosrs97.github.io/multiverse-simulator`)
no se puede poner ahí, así que lo recomendable es comprar un dominio (unos 10 €/año en Namecheap,
Cloudflare, Porkbun, IONOS…) y conectarlo a GitHub Pages:

1. En el repositorio: **Settings → Pages → Custom domain**, escribe tu dominio y guarda.
2. En tu proveedor de dominio, crea estos registros DNS:
   - Registros `A` del dominio raíz → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - Registro `CNAME` de `www` → `carlosrs97.github.io`
3. Cuando GitHub lo verifique, marca **Enforce HTTPS**.
4. Cambia `https://carlosrs97.github.io/multiverse-simulator/` por tu dominio en `index.html`
   (canonical, og:url, og:image, twitter:image y datos estructurados), `privacidad.html`,
   `robots.txt` y `sitemap.xml`.

### 2. Cuenta de AdSense
1. Entra en <https://adsense.google.com> con tu cuenta de Google y regístrate (datos de pago y fiscales).
2. **Sitios → Añadir sitio**: escribe tu dominio.
3. Para verificar la propiedad, elige la opción de **meta etiqueta**: en `index.html` quita los
   comentarios de la línea `google-adsense-account` y pon tu ID `ca-pub-…`.
4. Pon el mismo ID en `js/ads.js` (`client: "ca-pub-…"`).
5. Pide la revisión. Suele tardar de unos días a unas semanas. Ayuda tener visitas reales.

### 3. Aviso de consentimiento (obligatorio en Europa)
Para mostrar anuncios a visitantes del Espacio Económico Europeo, Reino Unido y Suiza hace falta una
plataforma de consentimiento certificada por Google. La más sencilla es la de la propia AdSense:
**Privacidad y mensajes → Normativas europeas → Crear mensaje**, elige tu sitio, idioma español e
inglés, y publícalo. El botón "Gestionar cookies" del pie ya está conectado a ese aviso.

### 4. Bloques de anuncios
- Rápido: activa **Anuncios automáticos** en el panel de AdSense. No hace falta tocar nada más.
- Con más control: crea tres bloques **Display adaptables** y pega sus números (`data-ad-slot`) en
  `js/ads.js` → `slots.home`, `slots.side` y `slots.result`.

### 5. ads.txt
Cuando tengas el ID, edita `ads.txt`: quita la `#` de la última línea y pon tu `pub-…`. Con el
dominio propio quedará en `tudominio.com/ads.txt`, que es donde Google lo busca.

## Consejos
- No pulses tus propios anuncios ni pidas a nadie que lo haga: Google cierra cuentas por eso.
- Para tener tráfico: comparte partidas en redes (TikTok, Instagram, Reddit, Discord), donde la
  imagen `og.png` aparecerá al pegar el enlace.
- Revisa en Google Search Console que la web está indexada (envía `sitemap.xml`).

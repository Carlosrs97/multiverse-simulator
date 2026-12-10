// Anuncios (Google AdSense).
//
// CÓMO ACTIVARLOS (ver también MONETIZACION.md):
//   1. Cuando Google apruebe tu sitio, copia tu ID de editor ("ca-pub-1234567890123456")
//      en `client` (aquí abajo) y en la etiqueta <meta name="google-adsense-account"> de index.html.
//   2. Opcional: crea en AdSense tres bloques de anuncios "display" adaptables y pega sus
//      números (data-ad-slot) en `slots`. Si los dejas vacíos, se usan los anuncios
//      automáticos (Auto ads) que configures en el panel de AdSense.
//   3. Pon tu ID también en el archivo ads.txt (en la raíz de tu dominio).
//
// Mientras `client` esté vacío no se carga nada de Google: ni scripts, ni cookies, ni huecos.
// El aviso de consentimiento (RGPD) lo muestra la propia plataforma de Google (CMP certificada)
// cuando lo activas en AdSense → Privacidad y mensajes.
export const ADS = {
  client: "", // "ca-pub-XXXXXXXXXXXXXXXX"
  slots: {
    home: "",   // portada, debajo de la lista de participantes
    side: "",   // panel lateral de la partida (solo escritorio)
    result: ""  // pantalla final, debajo del ganador
  }
};

let loaded = false;
export const adsOn = () => !!ADS.client;

function loadScript() {
  if (loaded || !ADS.client) return;
  loaded = true;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADS.client)}`;
  s.crossOrigin = "anonymous";
  document.head.appendChild(s);
}

// Rellena un hueco (<div class="adslot" data-slot="...">) con su bloque de anuncio.
export function fillAd(el, label) {
  if (!el || !ADS.client || el.dataset.done) return;
  const slot = ADS.slots[el.dataset.slot];
  if (!slot) return; // sin bloque propio: se encargan los anuncios automáticos
  el.dataset.done = "1";
  el.hidden = false;
  el.innerHTML = `<span class="adlbl">${label}</span><ins class="adsbygoogle" style="display:block" data-ad-client="${ADS.client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch { /* el bloqueador de anuncios lo impide */ }
}

export function initAds(label) {
  if (!ADS.client) return;
  loadScript();
  document.querySelectorAll(".adslot[data-slot]").forEach((el) => fillAd(el, label));
}

// Vuelve a abrir el aviso de privacidad de Google (si está activo) para cambiar el consentimiento.
export function openPrivacyChoices() {
  window.googlefc = window.googlefc || {};
  window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
  window.googlefc.callbackQueue.push(() => window.googlefc.showRevocationMessage && window.googlefc.showRevocationMessage());
}

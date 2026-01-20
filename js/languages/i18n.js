// === Motor simple de internacionalización (i18n) ===
// - Detecta el idioma (URL -> <html lang> -> navegador -> fallback)
// - Carga diccionarios JSON por idioma (./lang/{lang}.json)
// - Traduce nodos con el atributo data-i18n y soporta variables/pluralización
const I18N = {
  supported: ["es", "en", "pt"],   // Idiomas soportados (código ISO-639-1 en minúsculas)
  default: "en",                   // Idioma por defecto (fallback)
  dicts: {},                       // Cache de diccionarios cargados: { lang: {...} }
  current: null                    // Idioma actual activo
};

const translate = {
  dicts: {
    es: {
      serverConnectionProblem: "Problemas de conexión con el servidor",
      retry: "Reintentar",
      httpNetworkIssues: "Problemas de red: Verifique su conexión con Internet.",
      httpServerNotFoud: "Error HTTP 404: Servidor no encontrado.",
      httpInternalServerError: "Error HTTP 500: Error interno del servidor.",
      httpUnknownError: "Error HTTP desconocido:"
    },
    pt: {
      serverConnectionProblem: "Problemas de conexão com o servidor",
      retry: "Reintentar",
      httpNetworkIssues: "Problemas de rede: Verifique sua conexão com a internet.",
      httpServerNotFoud: "Erro HTTP 404: Servidor não encontrado.",
      httpInternalServerError: "Erro HTTP 500: Erro interno do servidor.",
      httpUnknownError: "Erro HTTP desconhecido:"
    },
    en: {
      serverConnectionProblem: "Server connection problem",
      retry: "Retry",
      httpNetworkIssues: "Network issues: Check your internet connection.",
      httpServerNotFoud: "HTTP 404 error: Server not found.",
      httpInternalServerError: "HTTP 500 error: Internal server error.",
      httpUnknownError: "Unknown HTTP error:"
    }
  }
};

const S = App.storage;

// ======== Carga de diccionario y activación del idioma ========
async function loadLang(lang) {
  // Normaliza a un idioma soportado
  if (!I18N.supported.includes(lang)) lang = I18N.default;

  // Carga perezosa del diccionario si no está cacheado
  if (!I18N.dicts[lang]) {
    I18N.dicts[lang] = translate.dicts[lang];
  }

  // Activa idioma
  I18N.current = lang;
  document.documentElement.lang = lang;

  // Recorre el DOM y traduce
  translatePage();

  // Ejemplos con Intl (fecha/moneda) que dependen del idioma actual
  formatIntlExamples();
}

// ======== Utilidades de lectura/traducción ========
function getKey(dict, path) {
  // Acceso profundo por path del tipo "home.header.title"
  return path.split(".").reduce((acc, k) => (acc ? acc[k] : undefined), dict);
}
function interpolate(str, args) {
  // Interpolación de variables: "Hola {{name}}" con args = { name: "Ana" }
  args = args || {};
  return String(str).replace(/\{\{(\w+)\}\}/g, function (_, k) {
    var v = args[k];
    return (v == null) ? "" : v; // v == null cubre null y undefined
  });
}
function pluralize(entry, args) {
  // Soporta pluralización simple según conteo:
  // - entry puede ser string o un objeto { one: "...", other: "..." }
  args = args || {};
  const count = Number(args.count);

  if (typeof entry === "string") {
    return interpolate(entry, args);
  }

  if (entry && typeof entry === "object") {
    // Selecciona forma: si count === 1 usa "one", si no "other".
    // Fallbacks seguros si alguna forma falta.
    const form = (count === 1)
      ? (entry.one != null ? entry.one : (entry.other != null ? entry.other : ""))
      : (entry.other != null ? entry.other : (entry.one != null ? entry.one : ""));

    return interpolate(form, args);
  }

  return "";
}
function translateNode(node) {
  // Traduce un nodo que tenga data-i18n="clave" o "clave@attr"
  const descriptor = node.getAttribute("data-i18n");
  if (!descriptor) return;

  // Si viene con "@", se trata de un atributo (ej: title, placeholder, aria-label)
  let key = descriptor, attr = null;
  if (descriptor.includes("@")) [key, attr] = descriptor.split("@");

  // Argumentos opcionales para interpolación/pluralización
  let args = {};
  const rawArgs = node.getAttribute("data-i18n-args");
  if (rawArgs) { try { args = JSON.parse(rawArgs); } catch {} }

  // Busca el valor en el diccionario activo
  const value = getKey(I18N.dicts[I18N.current], key);  
  if (value === undefined) return;

  // Resuelve pluralización/interpolación
  const text = pluralize(value, args);

  // Escribe en atributo o en contenido según corresponda
  if (attr) node.setAttribute(attr, text);
  else if ("value" in node && node.tagName === "INPUT") node.value = text;
  else node.textContent = text;
}
function translatePage() {
  // Traduce todos los nodos con data-i18n en la página
  document.querySelectorAll("[data-i18n]").forEach(translateNode);
}

// ======== Ejemplos usando Intl (fecha y moneda) ========
function formatIntlExamples() {
  const lang = I18N.current || I18N.default;

  // Fecha/hora “hoy”
  const todayEl = document.getElementById("today");
  if (todayEl) {
    const dt = new Intl.DateTimeFormat(lang, { dateStyle: "full", timeStyle: "short" });
    todayEl.textContent = dt.format(new Date());
  }

  // Precio formateado (elige EUR para es, USD para el resto a modo de ejemplo)
  const priceEl = document.getElementById("price");
  if (priceEl) {
    const currency = lang === "es" ? "EUR" : "USD";
    priceEl.textContent = new Intl.NumberFormat(lang, { style: "currency", currency }).format(1234.56);
  }
}

// ======== Bootstrap (elige idioma y carga diccionario al cargar el DOM) ========
document.addEventListener("DOMContentLoaded", async () => {
  let lang = I18N.default;

  // Si el navegador expone un lenguaje, intenta usar su subtag primario (antes del '-')
  if (navigator && navigator.language && navigator.language.split('-')[0]) {
    // Nota: “currentLanguge” está escrito así en el código original; lo mantenemos para no cambiar lógica.
    const currentLanguge = navigator.language.split('-')[0].toLowerCase();
    if (I18N.supported.some(s => s == currentLanguge)) {
      lang = currentLanguge;
      S.set('dl', lang);
      S.set('currentLanguage', navigator.language);
    }
  }
  
  window.addEventListener("reloadTraduction", () => {
	  translatePage();
  });

  // Carga diccionario y aplica traducciones
  await loadLang(lang);
});

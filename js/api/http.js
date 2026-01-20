(function (App) {
  'use strict';
  // === Módulo HTTP ===
  // Crea/usa el namespace App.http y expone helpers para GET/HEAD/POST.
  const H = App.http = App.http || {};

  /**
   * callHttps(url)
   * Hace una solicitud GET asíncrona con XMLHttpRequest.
   * - Resuelve con el objeto XHR cuando status es 2xx.
   * - Rechaza con objeto {code, message} para distintos errores (HTTP, red, timeout, excepción).
   * Útil para descargar JSON/recursos donde queremos acceso a responseText y status.
   */
  H.callHttps = function (url) {
    return new Promise((resolve, reject) => {
      const timeout = 20000; // 20s de timeout
      const xmlHttps = new XMLHttpRequest();
      xmlHttps.timeout = timeout;
      xmlHttps.open("GET", url, true); // true = async

      // Se dispara cada vez que cambia el estado interno del XHR
      xmlHttps.onreadystatechange = function () {
        if (xmlHttps.readyState === 4) { // DONE
          if (xmlHttps.status >= 200 && xmlHttps.status < 300) {
            // OK → devolvemos el XHR completo por si el llamador quiere leer headers/response
            resolve(xmlHttps);
          } else {
            // Error HTTP (404, 500, etc.)
            reject({ code: xmlHttps.status, message: xmlHttps.statusText || "Error HTTP" });
          }
        }
      };

      // Errores de red (DNS caído, sin internet, CORS bloqueado en algunos casos)
      xmlHttps.onerror   = function () { reject({ code: 0,   message: "Error de red" }); };
      // Tiempo de espera agotado (no hubo respuesta en 20s)
      xmlHttps.ontimeout = function () { reject({ code: 408, message: "Tiempo de espera agotado" }); };

      try { 
        xmlHttps.send(null); 
      } catch (err) { 
        // Excepción al enviar (URL malformada, políticas del agente, etc.)
        reject({ code: -1, message: err.message }); 
      }
    });
  };

  /**
   * validateURL(url)
   * Verifica rápidamente si una URL responde con estado exitoso usando una
   * petición HEAD (no descarga el cuerpo).
   * - Devuelve true/false.
   * Nota: Puede verse afectado por CORS; si el servidor no permite HEAD desde
   * el origen actual, podría devolver false aun si la URL existe.
   */
  H.validateURL = async function (url) {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      return !!response.ok; // true si 2xx
    } catch (_) { 
      return false; // error de red o fetch bloqueado
    }
  };

  /**
   * validateAPI(urlBase)
   * Sonda de salud sincrónica a `${urlBase}/V3/Health`.
   * - Usa XHR sincrónico (tercer parámetro false) a propósito: algunos runtimes
   *   de Smart TV antiguos requieren un chequeo “en-línea” antes de seguir el flujo
   *   (evita condiciones de carrera sin traer promesas/polyfills).
   * - Devuelve true si no lanza (la propia API podría refinar el check).
   * - Devuelve false si ocurre una excepción (conexión/permiso/etc.).
   * Importante: las llamadas sincrónicas bloquean el hilo; usarlas puntualmente.
   */
  H.validateAPI = async function (url) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `${url}/V3/Health`, false); // sync probe
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(null);
      return true;
    } catch (_) {
      return false;
    }
  };

  /**
   * httpPost(url, data, options?)
   * Realiza un POST con cuerpo JSON.
   * - options.timeout (ms): timeout del XHR (default 15000).
   * - options.withCredentials (bool): incluye cookies/credenciales entre orígenes.
   * - options.headers (obj): headers adicionales a enviar.
   * Resuelve con { status, data, raw }:
   *   - data: JSON parseado si es válido, o null si no lo es.
   *   - raw: texto crudo de la respuesta (por diagnóstico).
   * Rechaza con Error(...) para HTTP no exitosos o fallos de red.
   */
  H.httpPost = function (url, data, options = {}) {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url, true); // async
      xhr.timeout = options.timeout ? options.timeout : 15000;
      xhr.withCredentials = !!options.withCredentials; // envía cookies si es true
      xhr.setRequestHeader('Content-Type', 'application/json;charset=UTF-8');

      // Headers personalizados opcionales
      if (options.headers) {
        for (const [k, v] of Object.entries(options.headers)) {
          xhr.setRequestHeader(k, v);
        }
      }

      // Éxito/fracaso HTTP
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 400) {
          try {
            // Intentamos parsear JSON si hay cuerpo
            const json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
            resolve({ status: xhr.status, data: json, raw: xhr.responseText });
          } catch {
            // Respuesta no-JSON (por ejemplo, texto/HTML) → devolvemos raw
            resolve({ status: xhr.status, data: null, raw: xhr.responseText });
          }
        } else {
          // Códigos 4xx/5xx → rechazamos con mensaje legible
          reject(new Error(`HTTP ${xhr.status}: ${xhr.statusText || 'Error en la solicitud'}`));
        }
      };

      // Errores de red (no resuelve DNS, desconexión, CORS duro)
      xhr.onerror   = () => reject(new Error('Error de red (onerror)'));
      // Timeout alcanzado
      xhr.ontimeout = () => reject(new Error('Timeout de la solicitud'));

      try { 
        // Enviamos el cuerpo como JSON string
        xhr.send(JSON.stringify(data)); 
      } catch (e) { 
        // Si falló la serialización o el envío
        reject(e); 
      }
    });
  };

})(window.App = window.App || {});

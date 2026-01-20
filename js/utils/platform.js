(function (App) {
  'use strict';
  // === Módulo Platform (Tizen/WebOS) ===
  // Expone utilidades de plataforma leyendo webapis.productinfo.*
  // Importante: en muchas TVs o en entornos fuera de Tizen, "webapis" puede no existir.
  // Por eso cada getter está envuelto en try/catch y, si no está disponible, devuelve "undefined"
  // para NO romper el flujo de la aplicación.

  // Crea/usa el namespace App.platform
  const P = App.platform = App.platform || {};

  /**
   * getGduid()
   * Devuelve el DUID (Device Unique ID) del TV (string).
   * Puede ser útil como identificador de instalación/registro.
   * Si falla o no existe, retorna undefined.
   */
  P.getGduid = function () {
    try { return webapis.productinfo.getDuid(); } catch (_) { return 'Not Version'; }
  };

  /**
   * getModel()
   * Devuelve el modelo de producto (string legible).
   * Si no se puede obtener, retorna undefined.
   */
  P.getModel = function () {
    try { return webapis.productinfo.getModel(); } catch (_) { return 'Not Version'; }
  };

})(window.App = window.App || {});

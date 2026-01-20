(function (App) {
  'use strict';
  // === Inicialización de namespaces globales ===
  // Creamos (o reutilizamos) contenedores en "App" para:
  // - state: estado mutable de la aplicación (cambia en runtime)
  // - cfg:   configuración estática/editable (constantes, toggles)
  // - refs:  referencias a elementos/instancias (si querés cachear nodos, timers, etc.)
  App.state = App.state || {};
  App.cfg   = App.cfg   || {};
  App.refs  = App.refs  || {};

  // Versión de la app (semántica) y código de versión (numérico, útil para comparar)
  App.cfg.version        = '1.3.0';
  App.cfg.appVersionCode = 0;

  // Plataforma objetivo (p.ej., 'tizen', 'webos', etc.) y tipo de dispositivo
  App.cfg.platform       = 'tizen';
  App.cfg.deviceTypeCode = 'app_smarttv_tizen';

  // ===== Estado mutable (se modifica durante la ejecución) =====
  // DNS/URLs resueltas para la webapp y la API
  App.state.webAppUrl   = undefined;
  App.state.webApiURL   = undefined;

  // Variables de plataforma y recursos crudos (se cargan desde el CDN/API)
  App.state.variables   = undefined;
  App.state.resources   = undefined;

  // URLs y flags para saber si usamos API primaria o secundaria
  App.state.primaryAPI   = '';
  App.state.secondaryAPI = '';
  App.state.usePrimary   = false;
  App.state.useSecondary = false;

})(window.App = window.App || {});

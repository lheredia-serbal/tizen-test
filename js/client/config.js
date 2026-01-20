(function (App) {
  'use strict';

    // === Inicialización de configuración por cliente ===
    // Creamos (o reutilizamos) contenedores en "App" para:
    // - client: estado mutable de la aplicación (cambia en runtime)
    App.client = App.client || {};

    // ===== Configuración estática (editable) =====
    // URLs de los CDNs donde vive la configuración central (JSON de recursos/variables)
    App.client.primaryCDN   = 'https://cdndev.qvixprimary.com/v1/nebuladev.json';
    App.client.secondaryCDN = 'https://cdndev.qvixsecondary.com/v1/nebuladev.json';

    // Versión del sitio web embebido (si aplica) y nombre del cliente/plataforma
    App.client.productCode        = 'Nebuladev';
    App.client.client             = 'Nebula';
    App.client.resourceCode       = 'Nebula';
    App.client.AppCode            = 'NebulaSmartTvTizen';
    App.client.AppVersionCode     = '1.3.0';
})(window.App = window.App || {});

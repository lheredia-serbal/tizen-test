(function (App) {
  'use strict';
  // Extraemos atajos a config y estado global de la app
  const { cfg, state, client } = App;
  // Extraemos helpers HTTP del módulo App.http
  const { callHttps, validateURL, validateAPI } = App.http;

  // Namespace del backend (si no existe, lo creamos)
  const B = App.backend = App.backend || {};
  const S = App.storage;
  const P = App.platform;

  /**
   * getInitialConfiguration
   * Intenta descargar la configuración inicial desde el CDN primario;
   * si falla, prueba con el CDN secundario. Cuando obtiene la info,
   * procede a resolver DNS de la webapp.
   */
  B.getInitialConfiguration = async function () {
    try {
      // 1) Intento con CDN primario
      if (await B._getCDNS(client.primaryCDN)) {
        return true;
      }
    } catch (e1) {
      // 2) Si falla el primario, intento con CDN secundario
      try {
        if (await B._getCDNS(client.secondaryCDN)) {
          return true;
        }
      } catch (e2) {
        // 3) Si falla todo, muestro error en UI
    	window.dispatchEvent(new CustomEvent('hideLoading'));
        App.ui.showMessageError(e2.code, e2.message);
        return false;
      }
    }
    // Si ninguna arrojó error pero tampoco config válida, acá podríamos informar
    // App.ui.showMessageError(500, "Configuration can't be loaded");
  };

  /**
   * _getCDNS
   * Descarga el JSON de recursos desde el CDN indicado (cdnUrl).
   * - Setea APIs (primaria/secundaria) y valida cuál está OK.
   * - Resuelve la URL de la webapp (DNS) validando con HEAD.
   * - Descarga variables de plataforma.
   * - Ajusta el modo de login (por código QR vs teclado) según variable.
   * Devuelve true si se cargó una configuración válida.
   */
  B._getCDNS = async function (cdnUrl) {
    // Descarga vía XHR (envoltorio callHttps)
    const xmlHttps = await callHttps(cdnUrl);
    if (!xmlHttps.response) return false;

    // Parseo de todo el recurso central (recursos, smart_tv, etc.)
    state.resources = JSON.parse(xmlHttps.response);

    // Obtengo URLs de API del recurso 'ClientsApiUrl'
    const apiUrls = state.resources.resources.find(f => f.name === 'ClientsApiUrl');
    if (apiUrls) {
      state.primaryAPI   = apiUrls.primary;
      state.secondaryAPI = apiUrls.secondary;
    }

    // ==== Validación de APIs (health) ====
    // Intento API primaria primero; si está OK, la uso.
    let ok = false;
    if (state.primaryAPI) ok = await validateAPI(state.primaryAPI);
    if (ok) {
      state.usePrimary = true;
      state.webApiURL = state.primaryAPI;
    } else if (state.secondaryAPI) {
      // Si la primaria no valida, pruebo la secundaria
      ok = await validateAPI(state.secondaryAPI);
      if (ok) {
        state.useSecondary = true;
        state.webApiURL = state.secondaryAPI;
      }
    }

    // ==== Resolución de DNS para la webapp (versión Tizen) ====
    // Si el JSON trae URLs de web_app_url, intento validar primary y luego secondary
    if (state.resources.smart_tv && state.resources.smart_tv.tizen && state.resources.smart_tv.tizen.web_app_url) {
      const primaryDNS   = state.resources.smart_tv.tizen.web_app_url.primary;
      const secondaryDNS = state.resources.smart_tv.tizen.web_app_url.secondary;

      // HEAD a primary; si responde, uso esa
      let vd = primaryDNS ? await validateURL(primaryDNS) : false;
      if (vd) {
        state.webAppUrl = primaryDNS;
      } else {
        // Si no, pruebo con secondary
        vd = secondaryDNS ? await validateURL(secondaryDNS) : false;
        if (vd) state.webAppUrl = secondaryDNS;
      }
    }

    return true;
  };
  
  B.setInstallations = async function (successFn, errorFn) {
    console.log('language', S.get('currentLanguage'));
    try {
      try {
        const params = {
          "AppCode": client.AppCode,
          "guid": S.get('dguid'),
          "SiteUrl": state.webAppUrl,
          "restoreHandoffKey": S.get('drhk'),
          "SerialNumber": P.getGduid(),
          "model": P.getModel(),
          "appVersionCode": client.appVersionCode,
          "screenWidth": window.innerWidth,
          "screenHeight": window.innerHeight,
          "DeviceLanguage": S.get('currentLanguage'),
          "Type":
          {
              "Code": cfg.deviceTypeCode
          }
        }

        const resp = await App.http.httpPost(`${state.webApiURL}/V3/Installations?drh=1`, params, {
            timeout: 20000,
            headers: {}
        });

        if (successFn) successFn(resp);
      } catch (err) {
        if (errorFn) errorFn(err);
      }
    } catch (error) {
        // Callback externo opcional ante error de alto nivel
        if (errorFn) errorFn(error);
    }
  };

  B.getTransferToken = async function (successFn, errorFn) {
    try {
      try {
        const params = {
          "AppCode": client.AppCode,
          "guid": S.get('dguid'),
          "SiteUrl": state.webAppUrl,
          "restoreSecret": S.get('drs'),
          "SerialNumber": P.getGduid(),
          "appVersionCode": client.appVersionCode,
          "model": P.getModel(),
          "screenWidth": window.innerWidth,
          "screenHeight": window.innerHeight,
          "DeviceLanguage": S.get('currentLanguage'),
          "Type":
          {
              "Code": cfg.deviceTypeCode
          }
        }

        const resp = await App.http.httpPost(`${state.webApiURL}/V3/Auth/Restore`, params, {
            timeout: 20000,
            headers: {}
        });

        if (successFn) successFn(resp);
      } catch (err) {
        if (errorFn) errorFn(err);
      }
    } catch (error) {
        // Callback externo opcional ante error de alto nivel
        if (errorFn) errorFn(error);
    }
  };

  /**
   * _navigateURL
   * Construye la URL final de la webapp con plataforma/versión.
   * (Actualmente solo retorna el string; si se desea redireccionar,
   * descomentar window.location.replace(siteUrl);)
   */
  B.navigateURL = async function () {
    let queryString;
    queryString = client.AppVersionCode ? `?v=${client.AppVersionCode}` : '';
    queryString += client.client ? `${queryString ? '&' : '?'}c=${client.client}` : '';
    queryString += S.get('cacheTag') ? `${queryString ? '&' : '?'}rev=${S.get('cacheTag')}` : ''
    queryString += client.resourceCode ? `${queryString ? '&' : '?'}rc=${client.resourceCode}` : '';

    let fragment = '';

    fragment = S.get('dguid') ? `#dguid=${S.get('dguid')}` : '';
    fragment += S.get('dl') ? `${fragment ? '&' : '#'}dl=${S.get('dl')}` : '';
    fragment += S.get('al') ? `${fragment ? '&' : '#'}al=${S.get('al')}` : '';
    fragment += S.get('drhk') ? `${fragment ? '&' : '#'}drhk=${S.get('drhk')}` : '';
    fragment += S.get('tt') ? `${fragment ? '&' : '#'}tt=${S.get('tt')}` : '';

    const siteUrl = `${state.webAppUrl}/${cfg.platform}${queryString}${fragment}`;

    S.remove('tt');
    S.remove('drhk');
    console.log(siteUrl);
    window.location.replace(siteUrl);
  };

})(window.App = window.App || {});

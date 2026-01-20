(function (App) {
  'use strict';
  // Atajos a utilidades y estado global
  const S = App.storage;
  const B = App.backend
  
  var loading;
  var pageContainer;
  var retryButton;

  // Namespace/UI (crea si no existe)
  const UI = App.ui = App.ui || {};

  /**
   * init()
   * Punto de arranque de la capa de interfaz.
   * - Atiende teclas globales (incluye tecla RETURN de Tizen).
   * - Conecta botones y entradas del flujo de login.
   * - Enlaza eventos del teclado virtual (propio de la app).
   * - Dispara la carga de configuración inicial (CDN/API/DNS).
   * - Redibuja el QR ante cambios de tamaño de ventana.
   */
  UI.init = async function () { 

    try {
      // === Keydown global: captura teclas del control remoto / teclado físico ===
      
      loading = document.getElementById('loading');
      pageContainer = document.getElementById('container-error');
      retryButton = document.getElementById('btn-retry');
      
      document.addEventListener('keydown', function(e) {
        switch(e.keyCode){
          case 10009: 
            try { window.close() } catch(_) {}
            break;
          default:
            break;
        }
      });

      // === Arranca la carga/configuración inicial (CDN → API/DNS → variables) ===
      const response = await App.backend.getInitialConfiguration();

      if (response) {

        if (!S.get('drs')) {
          App.backend.setInstallations((resp) => {

            try {
              const data = resp.data.data;

              if (data) {
                if (data.guid) S.set('dguid', data.guid);
                if (data.restoreHandoffKey) S.set('drhk', data.restoreHandoffKey);
                if (data.restoreSecret) S.set('drs', data.restoreSecret);
                if (data.transferToken) S.set('tt', data.transferToken);
                if (data.cacheTag) S.set('cacheTag', data.cacheTag);
                if (data.deviceLanguage) S.set('al', data.deviceLanguage);
              }
              B.navigateURL();
            } catch {
              B.navigateURL();
            }
          }, (err) => {
            B.navigateURL();
          });
        } else {
          App.backend.getTransferToken((resp) => {
            
            try {
              const data = resp.data;

              if (data) {
                if (data.transferToken) S.set('tt', data.transferToken);
                if (data.cacheTag) S.set('cacheTag', data.cacheTag);
                if (data.deviceLanguage) S.set('al', data.deviceLanguage);
                B.navigateURL();
              } else {
                App.backend.setInstallations((resp) => {
                  const data = resp.data.data;

                  if (data) {
                    if (data.guid) S.set('dguid', data.guid);
                    if (data.restoreHandoffKey) S.set('drhk', data.restoreHandoffKey);
                    if (data.restoreSecret) S.set('drs', data.restoreSecret);
                    if (data.transferToken) S.set('tt', data.transferToken);
                    if (data.cacheTag) S.set('cacheTag', data.cacheTag);
                    if (data.deviceLanguage) S.set('al', data.deviceLanguage);
                  }
                  B.navigateURL();
                }, (err) => {
                  B.navigateURL();
                });
              }
            } catch {
              B.navigateURL();
            }
          }, (err) => {
            App.backend.setInstallations((resp) => {

              try {
                const data = resp.data.data;

                if (data) {
                  if (data.guid) S.set('dguid', data.guid);
                  if (data.restoreHandoffKey) S.set('drhk', data.restoreHandoffKey);
                  if (data.restoreSecret) S.set('drs', data.restoreSecret);
                  if (data.transferToken) S.set('tt', data.transferToken);
                  if (data.cacheTag) S.set('cacheTag', data.cacheTag);
                  if (data.deviceLanguage) S.set('al', data.deviceLanguage);
                }
                B.navigateURL();
              } catch {
                B.navigateURL();
              }
            }, (err) => {
              B.navigateURL();
            });
          });
        }
      }
    } catch {
      B.navigateURL();
    }
  };

  /**
   * showMessageError(status, statusText)
   * Mapea códigos HTTP a mensajes legibles y los muestra en la UI (si existe el contenedor).
   */
  UI.showMessageError = function (status, statusText) {
    const errorMessage = document.getElementById('error-message');
    if (!errorMessage) return;
    if (status === 0)          errorMessage.setAttribute('data-i18n', 'httpNetworkIssues');
    else if (status === 404)   errorMessage.setAttribute('data-i18n', 'httpServerNotFoud');
    else if (status === 500)   errorMessage.setAttribute('data-i18n', 'httpInternalServerError');
    else                       errorMessage.setAttribute('data-i18n', 'httpUnknownError');
    
    window.dispatchEvent(new CustomEvent('reloadTraduction'));
  };
  
  // === Redibuja el QR si cambia el tamaño de la ventana (responsive) ===
  window.addEventListener("hideLoading", () => {
    loading.style.display = 'none';
    pageContainer.style.opacity = 1;
    retryButton.focus();
  });

  /**
   * retry()
   * Lugar para reintentar la carga si estás en una pantalla de error.
   * (Dejado como stub; descomentar la línea si se requiere.)
   */
  function retry() {
    // Reiniciar chequeos si tenés una UI de error
	pageContainer.style.opacity = 0;
	loading.style.display = 'flex';
    App.backend.getInitialConfiguration();
  };
  
  window.retry = retry; 

})(window.App = window.App || {});


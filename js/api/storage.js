
(function (App) {
  'use strict';

  function remove(key) { 
    try { 
      localStorage.removeItem(key); 
    } catch (_) {} 
  }

  function clear() { 
    try { 
      localStorage.clear(); 
    } catch (_) {} 
  }

  function get(key) {
    try { 
      return localStorage.getItem(key);
    } catch (_) {} 
  }

  function set(key, value) {
    try { 
      return localStorage.setItem(key, value);
    } catch (_) {} 
  }

  // API pública
  App.storagePublicAPI = {
    get: get,
    set: set,
    remove: remove,
    clear: clear
  };

  // La colgamos en App.storage
  App.storage = App.storagePublicAPI;

})(window.App = window.App || {});

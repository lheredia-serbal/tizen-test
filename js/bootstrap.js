// Escuchamos el evento "DOMContentLoaded", que se dispara cuando el navegador
// ya terminó de parsear todo el HTML y el árbol del DOM está disponible.
// (No espera a que carguen imágenes, hojas de estilo u otros recursos.)
document.addEventListener("DOMContentLoaded", () => {
  // Con el DOM listo, inicializamos la interfaz de la app.
  // Esta función suele enlazar eventos, preparar estados y dejar todo listo
  // para que el usuario interactúe.
  App.ui.init();
});

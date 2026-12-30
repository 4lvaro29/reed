/**
 * Menú hamburguesa para las páginas estáticas (producto, sector, contacto y 404).
 * El home tiene su propia lógica en js/app.js.
 */
(function () {
  var bg = document.getElementById("burger"),
    mn = document.getElementById("menu"),
    bp = document.getElementById("bp");
  if (!bg || !mn) return;
  function menu(o) {
    mn.hidden = !o;
    bg.setAttribute("aria-expanded", String(o));
    bg.setAttribute("aria-label", o ? "Cerrar menú" : "Abrir menú");
    if (bp) bp.setAttribute("d", o ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16");
  }
  bg.addEventListener("click", function (e) {
    e.stopPropagation();
    menu(mn.hidden);
  });
  document.addEventListener("click", function (e) {
    if (!mn.hidden && !mn.contains(e.target)) menu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !mn.hidden) {
      menu(false);
      bg.focus();
    }
  });
})();

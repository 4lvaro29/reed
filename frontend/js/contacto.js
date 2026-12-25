/**
 * newreed · página de contacto. Valida el formulario y abre el correo con el mensaje.
 * Depende de js/data.js (window.SITE).
 */
(function () {
  function $(i) {
    return document.getElementById(i);
  }
  function clearFieldError(el, anchor) {
    var m = document.getElementById((anchor || el).id + "Err");
    if (m) m.parentNode.removeChild(m);
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
  }
  function fieldError(el, msg, anchor) {
    var at = anchor || el,
      d = document.createElement("div");
    if (!at.id) at.id = el.id + "Wrap";
    d.className = "err ferr";
    d.id = at.id + "Err";
    d.setAttribute("role", "alert");
    d.textContent = msg;
    at.parentNode.insertBefore(d, at.nextSibling);
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", d.id);
    if (el.focus) el.focus();
    return null;
  }
  var form = $("cForm");
  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("cName").value.trim(),
      mail = $("cEmail").value.trim(),
      msg = $("cMsg").value.trim();
    var els = [$("cName"), $("cEmail"), $("cMsg")];
    els.forEach(function (el) {
      clearFieldError(el);
    });
    function bad(t, el) {
      return fieldError(el, t);
    }
    if (!name) return bad("Indica tu nombre.", $("cName"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))
      return bad("Ingresa un correo válido.", $("cEmail"));
    if (!msg) return bad("Escribe tu mensaje.", $("cMsg"));
    var body = msg + "\n\nNombre: " + name + "\nCorreo: " + mail;
    window.location.href =
      "mailto:" +
      SITE.contactEmail +
      "?subject=" +
      encodeURIComponent("Contacto de " + name) +
      "&body=" +
      encodeURIComponent(body);
    setTimeout(function () {
      $("cFields").hidden = true;
      $("cDone").hidden = false;
    }, 400);
  });
  form.addEventListener("input", function (e) {
    clearFieldError(e.target);
  });
  $("cAgain").addEventListener("click", function () {
    form.reset();
    $("cDone").hidden = true;
    $("cFields").hidden = false;
    $("cName").focus();
  });
})();

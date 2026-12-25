/**
 * newreed · página de contacto. Valida el formulario y abre el correo con el mensaje.
 * Depende de js/data.js (window.SITE).
 */
(function () {
  function $(i) {
    return document.getElementById(i);
  }
  var form = $("cForm");
  if (!form) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var er = $("cErr"),
      name = $("cName").value.trim(),
      mail = $("cEmail").value.trim(),
      msg = $("cMsg").value.trim();
    function bad(t, el) {
      er.textContent = t;
      el.focus();
    }
    if (!name) return bad("Indica tu nombre.", $("cName"));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))
      return bad("Ingresa un correo válido.", $("cEmail"));
    if (!msg) return bad("Escribe tu mensaje.", $("cMsg"));
    er.textContent = "";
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
  $("cAgain").addEventListener("click", function () {
    form.reset();
    $("cDone").hidden = true;
    $("cFields").hidden = false;
    $("cName").focus();
  });
})();

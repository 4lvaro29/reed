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
  function done(title, text, mailHref) {
    $("cDoneTitle").textContent = title;
    $("cDoneText").textContent = text;
    $("cEdit").hidden = !mailHref;
    $("cReopen").hidden = !mailHref;
    $("cSent").hidden = !mailHref;
    $("cAgain").hidden = !!mailHref;
    if (mailHref) $("cReopen").href = mailHref;
    $("cFields").hidden = true;
    $("cDone").hidden = false;
    $("cDoneTitle").scrollIntoView({ block: "nearest" });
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
    var href =
      "mailto:" +
      SITE.contactEmail +
      "?subject=" +
      encodeURIComponent("Contacto de " + name) +
      "&body=" +
      encodeURIComponent(body);
    window.location.href = href;
    setTimeout(function () {
      // El mensaje queda pendiente hasta que el cliente lo envíe desde su correo.
      done(
        "Falta enviar tu mensaje",
        "Todavía no lo recibimos. Se abrió tu aplicación de correo con el mensaje escrito: pulsa «Enviar» allí para completar el contacto. Hasta entonces queda pendiente. Si no se abrió, usa «Abrir correo nuevamente».",
        href,
      );
    }, 400);
  });
  form.addEventListener("input", function (e) {
    clearFieldError(e.target);
  });
  $("cEdit").addEventListener("click", function () {
    $("cDone").hidden = true;
    $("cFields").hidden = false;
    $("cMsg").focus();
  });
  $("cSent").addEventListener("click", function () {
    done(
      "¡Gracias!",
      "Si enviaste el correo, lo recibiremos y te responderemos al correo que indicaste.",
    );
  });
  $("cAgain").addEventListener("click", function () {
    form.reset();
    $("cDone").hidden = true;
    $("cFields").hidden = false;
    $("cName").focus();
  });
})();

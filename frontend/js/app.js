/**
 * newreed · lógica del sitio (catálogo, detalle, cotización, slider y menú).
 * Depende de js/data.js (window.SITE).
 */
(function () {
  // ===== Datos y estado =====
  var SEED = SITE.products;
  var ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg>';
  var user = [],
    sector = "Todos",
    cat = "Todas",
    q = "";
  try {
    var s = localStorage.getItem("insumos_user");
    if (s) user = JSON.parse(s) || [];
  } catch (e) {}
  function save() {
    try {
      localStorage.setItem("insumos_user", JSON.stringify(user));
    } catch (e) {
      return false;
    }
    return true;
  }
  function all() {
    return SEED.concat(user);
  }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(i) {
    return document.getElementById(i);
  }
  function visual(p) {
    return p.img
      ? '<img src="' + p.img + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" width="600" height="800">'
      : '<div class="ph">' + ICON + "<span>" + esc(p.cat) + "</span></div>";
  }

  // ===== Catálogo: filtros y render =====
  function renderTabs() {
    $("tabs").innerHTML = ["Todos", "Colegios", "Empresas"]
      .map(function (t) {
        return (
          '<button class="tab" aria-pressed="' +
          (t === sector) +
          '" data-s="' +
          t +
          '">' +
          t +
          "</button>"
        );
      })
      .join("");
  }
  function cats() {
    var set = {};
    all().forEach(function (p) {
      if (sector === "Todos" || p.sector === sector) set[p.cat] = 1;
    });
    return Object.keys(set).sort();
  }
  function renderChips() {
    var c = cats();
    if (c.indexOf(cat) < 0 && cat !== "Todas") cat = "Todas";
    $("chips").innerHTML = ["Todas"]
      .concat(c)
      .map(function (t) {
        return (
          '<button class="chip" aria-pressed="' +
          (t === cat) +
          '" data-c="' +
          esc(t) +
          '">' +
          esc(t) +
          "</button>"
        );
      })
      .join("");
  }
  function renderGrid() {
    var list = all().filter(function (p) {
      return (
        (sector === "Todos" || p.sector === sector) &&
        (cat === "Todas" || p.cat === cat) &&
        (!q || (p.name + " " + p.desc + " " + p.cat).toLowerCase().indexOf(q) >= 0)
      );
    });
    $("count").textContent = list.length + (list.length === 1 ? " producto" : " productos");
    $("grid").innerHTML = list.length
      ? list
          .map(function (p) {
            var tag = p.slug ? "a" : "button",
              attrs = p.slug ? ' href="productos/' + p.slug + '/"' : ' type="button"';
            return (
              "<" +
              tag +
              ' class="card"' +
              attrs +
              ' data-id="' +
              p.id +
              '" aria-label="Ver ' +
              esc(p.name) +
              '">' +
              visual(p) +
              '<div class="body"><span class="tag">' +
              p.sector +
              " · " +
              esc(p.cat) +
              "</span><h3>" +
              esc(p.name) +
              "</h3><p>" +
              esc(p.desc) +
              "</p></div></" +
              tag +
              ">"
            );
          })
          .join("")
      : '<div class="empty">No encontramos productos con esos filtros.</div>';
  }
  function render() {
    renderTabs();
    renderChips();
    renderGrid();
  }

  $("tabs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-s]");
    if (b) {
      sector = b.dataset.s;
      cat = "Todas";
      render();
    }
  });
  $("chips").addEventListener("click", function (e) {
    var b = e.target.closest("[data-c]");
    if (b) {
      cat = b.dataset.c;
      renderChips();
      renderGrid();
    }
  });
  $("q").addEventListener("input", function (e) {
    q = e.target.value.trim().toLowerCase();
    renderGrid();
  });

  // ===== Modal de detalle del producto =====
  var det = $("detail");
  $("grid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-id]");
    if (!b) return;
    if (b.tagName === "A") {
      // Clic normal: abre el modal. Con Ctrl/Cmd, Shift o clic central, se abre la página del producto.
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
    }
    var p = all().filter(function (x) {
      return x.id === b.dataset.id;
    })[0];
    if (!p) return;
    $("dBody").innerHTML =
      visual(p) +
      '<div class="d-info"><span class="tag">' +
      p.sector +
      " · " +
      esc(p.cat) +
      '</span><h2 id="dTitle">' +
      esc(p.name) +
      '</h2><p class="d-desc">' +
      esc(p.desc) +
      '</p><p class="hint d-note">Imagen referencial. El diseño, los colores y las tallas se personalizan según tu institución.</p></div>' +
      '<div class="actions"><button class="btn tertiary" data-close>Cerrar</button>' +
      (String(p.id).charAt(0) === "u"
        ? '<button class="btn ghost" data-del="' + p.id + '">Eliminar</button>'
        : "") +
      '<button class="btn" data-quote="' +
      p.id +
      '">Solicitar cotización</button></div>';
    det.showModal();
    lockScroll();
  });
  det.addEventListener("click", function (e) {
    if (e.target === det || e.target.closest("[data-close]")) det.close();
    var qb = e.target.closest("[data-quote]");
    if (qb) {
      det.close();
      location.hash = "cotizar-" + qb.dataset.quote;
      return;
    }
    var d = e.target.closest("[data-del]");
    if (d) {
      user = user.filter(function (x) {
        return x.id !== d.dataset.del;
      });
      save();
      det.close();
      render();
    }
  });

  // ===== Modal: agregar producto =====
  // var frm = $("form"),
  //   imgData = "";
  // function openForm() {
  //   $("cats").innerHTML = Object.keys(
  //     all().reduce(function (a, p) {
  //       a[p.cat] = 1;
  //       return a;
  //     }, {}),
  //   )
  //     .map(function (c) {
  //       return '<option value="' + esc(c) + '">';
  //     })
  //     .join("");
  //   ["fName", "fCat", "fDesc", "fImg"].forEach(function (i) {
  //     $(i).value = "";
  //   });
  //   imgData = "";
  //   $("prev").style.display = "none";
  //   $("err").textContent = "";
  //   frm.showModal();
  //   lockScroll();
  //   $("fName").focus();
  // }
  // $("addBtn").addEventListener("click", openForm);
  // $("fCancel").addEventListener("click", function () {
  //   frm.close();
  // });
  // frm.addEventListener("click", function (e) {
  //   if (e.target === frm) frm.close();
  // });
  // $("fImg").addEventListener("change", function (e) {
  //   var f = e.target.files[0];
  //   if (!f) return;
  //   var r = new FileReader();
  //   r.onload = function () {
  //     var im = new Image();
  //     im.onload = function () {
  //       var m = 640,
  //         k = Math.min(1, m / Math.max(im.width, im.height)),
  //         c = document.createElement("canvas");
  //       c.width = Math.round(im.width * k);
  //       c.height = Math.round(im.height * k);
  //       c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  //       imgData = c.toDataURL("image/jpeg", 0.8);
  //       $("prev").src = imgData;
  //       $("prev").style.display = "block";
  //     };
  //     im.onerror = function () {
  //       $("err").textContent = "No se pudo leer la imagen.";
  //     };
  //     im.src = r.result;
  //   };
  //   r.readAsDataURL(f);
  // });
  // $("fSave").addEventListener("click", function () {
  //   var n = $("fName").value.trim(),
  //     c = $("fCat").value.trim(),
  //     d = $("fDesc").value.trim();
  //   if (!n || !c || !d) {
  //     $("err").textContent = "Completa nombre, categoría y descripción.";
  //     return;
  //   }
  //   user.push({
  //     id: "u" + Date.now(),
  //     name: n,
  //     sector: $("fSector").value,
  //     cat: c,
  //     desc: d,
  //     img: imgData,
  //   });
  //   if (!save()) {
  //     user.pop();
  //     $("err").textContent = "No hay espacio para guardar esta imagen. Prueba con una más liviana.";
  //     return;
  //   }
  //   sector = $("fSector").value;
  //   cat = "Todas";
  //   frm.close();
  //   render();
  // });
  // ===== Slider de portada =====
  var sl = [].slice.call(document.querySelectorAll(".slide")),
    cur = 0,
    timer = null,
    hero = document.querySelector(".hero"),
    dots = $("dots");
  function go(n) {
    cur = (n + sl.length) % sl.length;
    sl.forEach(function (s, i) {
      s.classList.toggle("on", i === cur);
    });
    [].slice.call(dots.children).forEach(function (d, i) {
      d.setAttribute("aria-current", String(i === cur));
    });
  }
  if (sl.length < 2) {
    hero.classList.add("single");
  } else {
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    dots.innerHTML = sl
      .map(function (_, i) {
        return (
          '<button type="button" data-i="' +
          i +
          '" aria-label="Ir a la imagen ' +
          (i + 1) +
          '"></button>'
        );
      })
      .join("");
    go(0);
    var stop = function () {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    var play = function () {
      stop();
      if (!reduce)
        timer = setInterval(function () {
          go(cur + 1);
        }, 6000);
    };
    hero.querySelector(".prev").addEventListener("click", function () {
      go(cur - 1);
    });
    hero.querySelector(".next").addEventListener("click", function () {
      go(cur + 1);
    });
    dots.addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]");
      if (b) go(+b.dataset.i);
    });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", play);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", play);
    var x0 = null;
    hero.addEventListener(
      "touchstart",
      function (e) {
        x0 = e.touches[0].clientX;
      },
      { passive: true },
    );
    hero.addEventListener(
      "touchend",
      function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        x0 = null;
        if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
      },
      { passive: true },
    );
    play();
  }

  // ===== Menú hamburguesa =====
  var bg = $("burger"),
    mn = $("menu"),
    bp = $("bp");
  function menu(o) {
    mn.hidden = !o;
    bg.setAttribute("aria-expanded", String(o));
    bg.setAttribute("aria-label", o ? "Cerrar menú" : "Abrir menú");
    bp.setAttribute("d", o ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16");
  }
  bg.addEventListener("click", function (e) {
    e.stopPropagation();
    menu(mn.hidden);
  });
  mn.addEventListener("click", function (e) {
    if (e.target.closest("a,button")) menu(false);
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

  // ===== Página de cotización (ruta #cotizar-<id>) =====
  var MAIL = SITE.contactEmail;
  var qv = $("quoteView"),
    catEl = $("catalog"),
    qprod = null,
    BASE_TITLE = document.title;
  var SZ = SITE.sizes,
    qsel = {},
    qkind = "simple",
    qsending = false,
    qmailOnly = false;
  function kindOf(p) {
    var c = String(p.cat || "")
      .trim()
      .toLowerCase();
    if (["poleras", "polerones", "buzos", "delantales y cotonas"].indexOf(c) >= 0) return "sizes";
    if (c === "estandartes" || c === "artículos de premiación") return "measure";
    return "simple";
  }
  function qtotal() {
    var t = 0;
    Object.keys(qsel).forEach(function (k) {
      var n = parseInt(qsel[k], 10);
      if (n > 0) t += n;
    });
    $("qTotal").textContent = "Total: " + t + (t === 1 ? " unidad" : " unidades");
  }
  function qrows() {
    var list = SZ[qprod.sector] || SZ.Colegios;
    $("qSizeRows").innerHTML = list
      .filter(function (s) {
        return s in qsel;
      })
      .map(function (s) {
        return (
          '<div class="srow"><label for="qs' +
          s +
          '">Talla ' +
          s +
          '</label><input class="f" id="qs' +
          s +
          '" type="number" min="1" step="1" inputmode="numeric" data-qty="' +
          s +
          '" value="' +
          esc(qsel[s]) +
          '" placeholder="0"></div>'
        );
      })
      .join("");
    [].slice.call($("qSizeChips").children).forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.size in qsel));
    });
    qtotal();
  }
  function showQuote(p) {
    qprod = p;
    qkind = kindOf(p);
    qsel = {};
    $("qPrev").innerHTML =
      visual(p) +
      '<div class="qinfo"><span class="tag">' +
      p.sector +
      " · " +
      esc(p.cat) +
      "</span><h2>" +
      esc(p.name) +
      "</h2><p>" +
      esc(p.desc) +
      '</p><p class="qinfo-note">Imagen referencial</p></div>';
    ["qQty", "qContact", "qMeasure", "qNotes"].forEach(function (i) {
      $(i).value = "";
    });
    $("qErr").textContent = "";
    qmailOnly = false;
    qsending = false;
    qbtn(false);
    $("qFields").hidden = false;
    $("qDone").hidden = true;
    $("qSizesBox").hidden = qkind !== "sizes";
    $("qMeasureBox").hidden = qkind !== "measure";
    $("qQtyBox").hidden = qkind === "sizes";
    $("qNotesBox").hidden = qkind !== "measure";
    if (qkind === "sizes") {
      $("qSizeChips").innerHTML = (SZ[p.sector] || SZ.Colegios)
        .map(function (s) {
          return (
            '<button type="button" class="chip" data-size="' +
            s +
            '" aria-pressed="false">' +
            s +
            "</button>"
          );
        })
        .join("");
      qrows();
    }
    if (qkind === "measure") {
      var est = String(p.cat).trim().toLowerCase() === "estandartes";
      $("qMeasureL").textContent = est
        ? "Medida (ancho x alto, en cm)"
        : "Medidas (alto, ancho, etc.)";
      $("qMeasure").placeholder = est ? "Ej: 80 x 120 cm" : "Ej: 25 cm de alto";
      $("qNotes").placeholder = est
        ? "Ej: con mástil, flecos dorados…"
        : "Ej: material, texto a grabar…";
    }
  }
  function route() {
    var m = /^#cotizar-([A-Za-z0-9]+)$/.exec(location.hash);
    var p = m
      ? all().filter(function (x) {
          return x.id === m[1];
        })[0]
      : null;
    if (p) {
      if (!qprod || qprod.id !== p.id) showQuote(p);
      qprod = p;
      hero.hidden = true;
      catEl.hidden = true;
      qv.hidden = false;
      document.title = "Cotizar · " + p.name + " · newreed";
      window.scrollTo(0, 0);
    } else {
      qprod = null;
      hero.hidden = false;
      catEl.hidden = false;
      qv.hidden = true;
      document.title = BASE_TITLE;
    }
  }
  // Mensajes de error bajo el campo que corresponde.
  function clearFieldErrors(root) {
    var list = root.querySelectorAll(".ferr");
    for (var i = 0; i < list.length; i++) list[i].parentNode.removeChild(list[i]);
    list = root.querySelectorAll("[aria-invalid]");
    for (var j = 0; j < list.length; j++) {
      list[j].removeAttribute("aria-invalid");
      list[j].removeAttribute("aria-describedby");
    }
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
  function qcheck() {
    var er = $("qErr"),
      c = $("qContact").value.trim(),
      out = { total: 0, detail: "" },
      rows = [];
    function bad(msg, el, anchor) {
      return fieldError(el, msg, anchor);
    }
    clearFieldErrors(qv);
    er.textContent = "";
    if (qkind === "sizes") {
      var list = SZ[qprod.sector] || SZ.Colegios,
        lines = [];
      if (!Object.keys(qsel).length)
        return bad("Elige al menos una talla.", $("qSizeChips").querySelector("button"), $("qSizeChips"));
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (!(s in qsel)) continue;
        var n = parseInt(qsel[s], 10);
        if (!(n >= 1)) return bad("Indica la cantidad de la talla " + s + ".", $("qs" + s), $("qs" + s).closest(".srow"));
        lines.push("- Talla " + s + ": " + n);
        rows.push({ talla: s, cantidad: n });
        out.total += n;
      }
      out.detail =
        "Tallas y cantidades:\n" +
        lines.join("\n") +
        "\nTotal: " +
        out.total +
        (out.total === 1 ? " unidad" : " unidades");
    } else {
      var md = "",
        nt = "";
      if (qkind === "measure") {
        md = $("qMeasure").value.trim();
        if (!md) return bad("Indica la medida.", $("qMeasure"));
      }
      var q = parseInt($("qQty").value, 10);
      if (!(q >= 1)) return bad("Ingresa una cantidad válida (mínimo 1).", $("qQty"));
      out.total = q;
      out.detail = (md ? "Medida: " + md + "\n" : "") + "Cantidad: " + q;
      if (qkind === "measure") {
        nt = $("qNotes").value.trim();
        if (nt) out.detail += "\nObservaciones: " + nt;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c))
      return bad("Ingresa un correo válido.", $("qContact"));
    out.c = c;
    // Datos estructurados para la API (el servidor recalcula el total).
    out.payload = {
      correo: c,
      producto: { id: String(qprod.id), nombre: qprod.name, sector: qprod.sector, categoria: qprod.cat },
      tipo: qkind === "sizes" ? "tallas" : qkind === "measure" ? "medida" : "simple",
    };
    if (qkind === "sizes") out.payload.tallas = rows;
    else out.payload.cantidad = out.total;
    if (md) out.payload.medida = md;
    if (nt) out.payload.observaciones = nt;
    return out;
  }
  function qmailto(d) {
    var m =
      "Hola, quiero solicitar una cotización.\n\nProducto: " +
      qprod.name +
      " (" +
      qprod.sector +
      " · " +
      qprod.cat +
      ")\n" +
      d.detail +
      "\nCorreo de quien cotiza: " +
      d.c;
    return (
      "mailto:" +
      MAIL +
      "?subject=" +
      encodeURIComponent("Cotización: " + qprod.name) +
      "&body=" +
      encodeURIComponent(m)
    );
  }
  // Pantalla final. Con mailHref la solicitud queda pendiente: el cliente aún debe enviar el correo.
  function qfinish(title, text, mailHref) {
    $("qDoneTitle").textContent = title;
    $("qDoneText").textContent = text;
    $("qEdit").hidden = !mailHref;
    $("qReopen").hidden = !mailHref;
    $("qSent").hidden = !mailHref;
    $("qBackDone").hidden = !!mailHref;
    if (mailHref) $("qReopen").href = mailHref;
    $("qFields").hidden = true;
    $("qDone").hidden = false;
    $("qDoneTitle").scrollIntoView({ block: "nearest" });
  }
  function qpending(d) {
    qfinish(
      "Falta enviar tu solicitud",
      "Todavía no la recibimos. Se abrió tu aplicación de correo con la cotización escrita: pulsa «Enviar» allí para completarla. Hasta entonces queda pendiente. Si no se abrió, usa «Abrir correo nuevamente».",
      qmailto(d),
    );
  }
  function qbtn(busy, label) {
    var a = $("qMail");
    a.textContent = label || "Enviar solicitud";
    if (busy) a.setAttribute("aria-disabled", "true");
    else a.removeAttribute("aria-disabled");
  }
  // Envía la cotización a la API. Si no responde, ofrece enviarla por correo.
  function qsend(d, a) {
    if (qsending) return;
    var er = $("qErr"),
      ctl = "AbortController" in window ? new AbortController() : null,
      timer = setTimeout(function () {
        if (ctl) ctl.abort();
      }, 10000);
    qsending = true;
    er.textContent = "";
    qbtn(true, "Enviando…");
    fetch(SITE.apiUrl.replace(/\/+$/, "") + "/api/cotizaciones", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(d.payload),
      signal: ctl ? ctl.signal : undefined,
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return {};
          })
          .then(function (body) {
            return { status: res.status, ok: res.ok, body: body };
          });
      })
      .then(function (r) {
        if (r.ok) {
          qbtn(false);
          qfinish(
            "¡Solicitud enviada!",
            "Recibimos tu solicitud de cotización. Te responderemos al correo que indicaste.",
          );
        } else if (r.status === 400) {
          // Datos que el cliente puede corregir: se muestran en el formulario.
          er.textContent = r.body.error || "Revisa los datos e inténtalo nuevamente.";
          qbtn(false);
        } else {
          throw new Error("API " + r.status);
        }
      })
      .catch(function () {
        // Sin conexión, tiempo agotado o error del servidor: respaldo por correo.
        qmailOnly = true;
        a.href = qmailto(d);
        qbtn(false, "Enviar por correo");
        er.textContent =
          "No pudimos enviar tu solicitud automáticamente. Pulsa «Enviar por correo» para mandarla desde tu aplicación de correo.";
      })
      .then(function () {
        clearTimeout(timer);
        qsending = false;
      });
  }
  qv.addEventListener("click", function (e) {
    if (e.target.closest("#qBack,[data-qback]")) {
      location.hash = "catalogo";
      return;
    }
    var ch = e.target.closest("[data-size]");
    if (ch) {
      var sz = ch.dataset.size;
      if (sz in qsel) delete qsel[sz];
      else qsel[sz] = "";
      qrows();
      return;
    }
    var a = e.target.closest("#qMail");
    if (!a || !qprod) return;
    var d = qcheck();
    if (!d) {
      e.preventDefault();
      return;
    }
    if (SITE.apiUrl && !qmailOnly && typeof fetch === "function") {
      e.preventDefault();
      qsend(d, a);
      return;
    }
    a.href = qmailto(d);
    setTimeout(function () {
      qpending(d);
    }, 400);
  });
  $("qEdit").addEventListener("click", function () {
    $("qDone").hidden = true;
    $("qFields").hidden = false;
    $("qContact").focus();
  });
  $("qSent").addEventListener("click", function () {
    qfinish(
      "¡Gracias!",
      "Si enviaste el correo, lo recibiremos y te responderemos al correo que indicaste.",
    );
  });
  qv.addEventListener("click", function (e) {
    var chips = e.target.closest("#qSizeChips");
    if (chips) {
      var first = chips.querySelector("[aria-invalid]");
      if (first) clearFieldError(first, chips);
    }
  });
  qv.addEventListener("input", function (e) {
    var row = e.target.closest(".srow");
    clearFieldError(e.target, row);
    var s = e.target.dataset && e.target.dataset.qty;
    if (s) {
      qsel[s] = e.target.value;
      qtotal();
    }
  });
  window.addEventListener("hashchange", route);
  route();

  // ===== Bloqueo de scroll al abrir modales =====
  function lockScroll() {
    document.documentElement.classList.toggle("lock", !!document.querySelector("dialog[open]"));
  }
  document.addEventListener("close", lockScroll, true);
  document.addEventListener(
    "cancel",
    function () {
      setTimeout(lockScroll, 0);
    },
    true,
  );
  render();
})();

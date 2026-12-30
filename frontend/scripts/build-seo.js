#!/usr/bin/env node
/**
 * newreed · generador de SEO (sin dependencias; requiere Node 18+).
 *
 *   node scripts/build-seo.js
 *
 * Lee js/data.js y genera / actualiza:
 *   - productos/<slug>/index.html   una página indexable por producto
 *   - colegios/index.html y empresas/index.html   páginas por sector
 *   - 404.html, sitemap.xml, robots.txt, site.webmanifest
 *   - dentro de index.html: <head> SEO, catálogo prerenderizado y bloque de enlaces internos
 *     (entre los marcadores <!--seo:...--> ... <!--/seo:...-->; no los borres)
 *
 * Vuelve a ejecutarlo cada vez que cambies productos, textos o el dominio.
 */
const fs = require("fs");
const path = require("path");

// ------------------------------------------------------------------ configuración
const SITE_URL = "https://www.reedconfecciones.cl"; // dominio principal (con www, sin "/" final)
const BRAND = "Reed Confecciones";
const ALT_NAME = "newreed";
const TAGLINE = "Insumos para colegios y empresas";
const LOCALE = "es_CL";
const THEME_LIGHT = "#F8F7F4";
const THEME_DARK = "#0f1420";
const BRAND_COLOR = "#1B2A4A";
const HOME_TITLE = "Uniformes y bordados para colegios y empresas | " + BRAND;
const HOME_DESC =
  "Poleras, buzos, corbatas, insignias, estandartes y artículos de premiación a medida para colegios y empresas. Solicita tu cotización online.";
const OG_IMAGE = "assets/img/og-image.jpg";
const OG_ALT = "Reed Confecciones: uniformes, bordados e insignias a medida para colegios y empresas";
const ROOT = path.join(__dirname, "..");

const SECTORS = {
  Colegios: {
    slug: "colegios",
    word: "colegios",
    title: "Uniformes y artículos para colegios | " + BRAND,
    h1: "Uniformes y artículos institucionales para colegios",
    desc: "Poleras, polerones, buzos, corbatas, boinas, insignias, estandartes y más para colegios. Confección a medida con tu escudo. Solicita tu cotización.",
    intro:
      "Todo lo que tu colegio necesita para vestir e identificar a su comunidad: uniformes, accesorios y artículos de ceremonia. Cada pedido se confecciona a medida, con el escudo, los colores y las tallas de tu institución.",
  },
  Empresas: {
    slug: "empresas",
    word: "empresas",
    title: "Vestuario corporativo y premios para empresas | " + BRAND,
    h1: "Vestuario corporativo y artículos de premiación para empresas",
    desc: "Poleras y jockey con el logo de tu empresa, trofeos y placas de reconocimiento personalizados. Solicita tu cotización online.",
    intro:
      "Vestuario con el logo de tu empresa y artículos de premiación para reconocer a tu equipo. Cada pedido se personaliza con tu marca, las tallas o las medidas que necesites.",
  },
};

// ------------------------------------------------------------------ utilidades
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const jsonLd = (obj) =>
  '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, "\\u003c") + "</script>";
const trunc = (s, n) =>
  s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,.;:\s]+$/, "") + "…";
const abs = (p) => SITE_URL + "/" + p.replace(/^\//, "");
const write = (rel, content) => {
  const f = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
};
const inject = (html, name, content) => {
  const re = new RegExp("(<!--seo:" + name + "-->)[\\s\\S]*?(<!--/seo:" + name + "-->)");
  if (!re.test(html)) throw new Error("Falta el marcador <!--seo:" + name + "--> en index.html");
  return html.replace(re, (_, a, b) => a + "\n" + content + "\n" + b);
};

function webpSize(file) {
  const b = fs.readFileSync(file);
  const t = b.toString("ascii", 12, 16);
  if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (t === "VP8L") {
    const v = b.readUInt32LE(21);
    return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 };
  }
  if (t === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  throw new Error("WebP no reconocido: " + file);
}

// ------------------------------------------------------------------ datos
const win = {};
new Function("window", fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8"))(win);
const products = win.SITE.products.map((p) => {
  if (!p.slug) throw new Error("Producto sin slug: " + p.id);
  if (!p.img) throw new Error("Producto sin imagen: " + p.id);
  const file = path.join(ROOT, p.img);
  if (!fs.existsSync(file)) throw new Error("No existe la imagen: " + p.img);
  return { ...p, size: webpSize(file), sec: SECTORS[p.sector] };
});
const slugs = new Set(products.map((p) => p.slug));
if (slugs.size !== products.length) throw new Error("Hay slugs repetidos");
products.forEach((p) => {
  if (!p.sec) throw new Error("Sector desconocido en " + p.id + ": " + p.sector);
});

const kindOf = (p) => {
  const c = String(p.cat).trim().toLowerCase();
  if (["poleras", "polerones", "buzos", "delantales y cotonas"].includes(c))
    return "Se cotiza por tallas, indicando la cantidad de cada una.";
  if (c === "estandartes" || c === "artículos de premiación")
    return "Se cotiza según la medida que necesites.";
  return "Se cotiza según la cantidad que necesites.";
};
const productUrl = (p) => abs("productos/" + p.slug + "/");

// ------------------------------------------------------------------ piezas de HTML
function headCommon({ title, desc, canonical, rel, jsonld, noindex, preload }) {
  const robots = noindex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  const og = abs(OG_IMAGE);
  const L = [
    "<title>" + esc(title) + "</title>",
    '<meta name="description" content="' + esc(desc) + '" />',
    canonical ? '<link rel="canonical" href="' + canonical + '" />' : "",
    '<meta name="robots" content="' + robots + '" />',
    '<meta name="theme-color" content="' + THEME_LIGHT + '" media="(prefers-color-scheme: light)" />',
    '<meta name="theme-color" content="' + THEME_DARK + '" media="(prefers-color-scheme: dark)" />',
    '<link rel="icon" href="' + rel + 'favicon.ico" sizes="any" />',
    '<link rel="icon" type="image/png" sizes="48x48" href="' + rel + 'favicon-48.png" />',
    '<link rel="icon" type="image/png" sizes="32x32" href="' + rel + 'favicon-32.png" />',
    '<link rel="apple-touch-icon" href="' + rel + 'apple-touch-icon.png" />',
    '<link rel="manifest" href="' + rel + 'site.webmanifest" />',
    preload || "",
  ];
  if (!noindex) {
    L.push(
      '<meta property="og:type" content="website" />',
      '<meta property="og:site_name" content="' + BRAND + '" />',
      '<meta property="og:locale" content="' + LOCALE + '" />',
      '<meta property="og:title" content="' + esc(title) + '" />',
      '<meta property="og:description" content="' + esc(desc) + '" />',
      '<meta property="og:url" content="' + canonical + '" />',
      '<meta property="og:image" content="' + og + '" />',
      '<meta property="og:image:type" content="image/jpeg" />',
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      '<meta property="og:image:alt" content="' + esc(OG_ALT) + '" />',
      '<meta name="twitter:card" content="summary_large_image" />',
      '<meta name="twitter:title" content="' + esc(title) + '" />',
      '<meta name="twitter:description" content="' + esc(desc) + '" />',
      '<meta name="twitter:image" content="' + og + '" />',
      '<meta name="twitter:image:alt" content="' + esc(OG_ALT) + '" />'
    );
  }
  if (jsonld) L.push(jsonLd(jsonld));
  return L.filter(Boolean).join("\n    ");
}

function header(rel, current) {
  const link = (href, text, key) =>
    '<a href="' + rel + href + '"' + (current === key ? ' aria-current="page"' : "") + ">" + text + "</a>";
  return `<header>
      <div class="wrap bar">
        <a class="brand" href="${rel || "./"}" aria-label="${BRAND}, ir al inicio">
          <img class="logo" src="${rel}assets/img/isotipo-96.png" alt="" width="40" height="40" />
          <span>${BRAND}<small>${TAGLINE}</small></span>
        </a>
        <nav class="dnav" aria-label="Principal">
          ${link("colegios/", "Colegios", "colegios")}
          ${link("empresas/", "Empresas", "empresas")}
          ${link("contacto.html", "Contacto", "__contacto")}
        </nav>
        <button class="burger" id="burger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path id="bp" d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <nav class="menu" id="menu" aria-label="Menú principal" hidden>
          ${link("colegios/", "Colegios", "colegios")}
          ${link("empresas/", "Empresas", "empresas")}
          ${link("contacto.html", "Contacto", "__contacto")}
        </nav>
      </div>
    </header>`;
}

const footer = (rel) => `<footer>
      <div class="wrap">
        <strong class="footer-title">Contacto</strong><br />© ${BRAND} · Cotizaciones por volumen ·
        Personalización con logo e institución ·
        <a href="${rel || "./"}">Volver al inicio</a>
      </div>
    </footer>`;

function crumbs(rel, items) {
  const li = items
    .map((it, i) =>
      i === items.length - 1
        ? '<li aria-current="page">' + esc(it.name) + "</li>"
        : '<li><a href="' + rel + it.href + '">' + esc(it.name) + "</a></li>"
    )
    .join("");
  return '<nav class="crumbs" aria-label="Migas de pan"><ol>' + li + "</ol></nav>";
}

function breadcrumbLd(url, items) {
  return {
    "@type": "BreadcrumbList",
    "@id": url + "#breadcrumb",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

function card(p, rel) {
  return (
    '<a class="card" href="' + rel + "productos/" + p.slug + '/" data-id="' + p.id + '" aria-label="Ver ' + esc(p.name) + '">' +
    '<img src="' + rel + p.img + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" width="600" height="800">' +
    '<div class="body"><span class="tag">' + p.sector + " · " + esc(p.cat) + "</span><h3>" + esc(p.name) +
    "</h3><p>" + esc(p.desc) + "</p></div></a>"
  );
}

function page({ rel, title, desc, canonical, jsonld, body, current, noindex }) {
  return `<!DOCTYPE html>
<html lang="es-CL">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    ${headCommon({ title, desc, canonical, rel, jsonld, noindex })}
    <link rel="stylesheet" href="${rel}css/styles.css" />
  </head>
  <body>
    ${header(rel, current)}
    ${body}
    ${footer(rel)}
    <script src="${rel}js/nav.js" defer></script>
  </body>
</html>
`;
}

// ------------------------------------------------------------------ páginas de producto
const warnings = [];
products.forEach((p) => {
  const rel = "../../";
  const url = productUrl(p);
  const title = p.name + " para " + p.sec.word + " | " + BRAND;
  const desc = trunc(p.desc, 158);
  if (title.length > 65) warnings.push("Título largo (" + title.length + "): " + title);
  const items = [
    { name: "Inicio", href: "", url: abs("") },
    { name: p.sector, href: p.sec.slug + "/", url: abs(p.sec.slug + "/") },
    { name: p.name, href: "", url: url },
  ];
  const related = products
    .filter((o) => o.id !== p.id && o.sector === p.sector)
    .sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat))
    .slice(0, 4);
  const img = abs(p.img);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["WebPage", "ItemPage"],
        "@id": url + "#webpage",
        url,
        name: title,
        description: desc,
        inLanguage: "es-CL",
        isPartOf: { "@id": abs("") + "#website" },
        primaryImageOfPage: { "@id": url + "#image" },
        breadcrumb: { "@id": url + "#breadcrumb" },
      },
      { "@type": "ImageObject", "@id": url + "#image", url: img, contentUrl: img, width: p.size.w, height: p.size.h, caption: p.name },
      breadcrumbLd(url, items),
    ],
  };
  const body = `<main class="wrap">
      ${crumbs(rel, items)}
      <article class="pdp">
        <div class="pdp-media">
          <img src="${rel}${p.img}" alt="${esc(p.name)}" width="${p.size.w}" height="${p.size.h}" fetchpriority="high" decoding="async" />
        </div>
        <div class="pdp-info">
          <span class="tag">${p.sector} · ${esc(p.cat)}</span>
          <h1>${esc(p.name)}</h1>
          <p class="lead">${esc(p.desc)}</p>
          <ul class="facts">
            <li><strong>Sector:</strong> ${p.sector}</li>
            <li><strong>Categoría:</strong> ${esc(p.cat)}</li>
            <li><strong>Cotización:</strong> ${kindOf(p)}</li>
          </ul>
          <div class="pdp-actions">
            <a class="btn" href="${rel}#cotizar-${p.id}">Solicitar cotización</a>
            <a class="btn ghost" href="${rel}${p.sec.slug}/">Ver más para ${p.sec.word}</a>
          </div>
          <p class="hint">Imagen referencial. El diseño, los colores y las tallas o medidas se personalizan según tu institución.</p>
        </div>
      </article>
      <section class="related" aria-labelledby="relT">
        <h2 id="relT">Otros productos para ${p.sec.word}</h2>
        <div class="grid grid--dense">${related.map((r) => card(r, rel)).join("")}</div>
      </section>
    </main>`;
  write("productos/" + p.slug + "/index.html", page({ rel, title, desc, canonical: url, jsonld: ld, body, current: "" }));
});

// ------------------------------------------------------------------ páginas de sector
Object.entries(SECTORS).forEach(([name, s]) => {
  const rel = "../";
  const url = abs(s.slug + "/");
  const list = products.filter((p) => p.sector === name);
  const items = [
    { name: "Inicio", href: "", url: abs("") },
    { name: name, href: "", url },
  ];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url + "#webpage",
        url,
        name: s.title,
        description: s.desc,
        inLanguage: "es-CL",
        isPartOf: { "@id": abs("") + "#website" },
        breadcrumb: { "@id": url + "#breadcrumb" },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: productUrl(p), name: p.name })),
        },
      },
      breadcrumbLd(url, items),
    ],
  };
  const sections = `<section class="cat-sec" aria-labelledby="prodT">
        <h2 id="prodT">Productos para ${s.word} (${list.length})</h2>
        <div class="grid grid--dense">${list.map((p) => card(p, rel)).join("")}</div>
      </section>`;
  const other = name === "Colegios" ? SECTORS.Empresas : SECTORS.Colegios;
  const body = `<main class="wrap">
      ${crumbs(rel, items)}
      <div class="page-head">
        <h1>${esc(s.h1)}</h1>
        <p>${esc(s.intro)}</p>
      </div>
      ${sections}
      <section class="seo-text" aria-labelledby="otroT">
        <h2 id="otroT">¿Buscas otro tipo de producto?</h2>
        <p>También tenemos <a href="${rel}${other.slug}/">productos para ${other.word}</a>. Si necesitas algo distinto, <a href="${rel}contacto.html">escríbenos</a>.</p>
      </section>
    </main>`;
  write(s.slug + "/index.html", page({ rel, title: s.title, desc: s.desc, canonical: url, jsonld: ld, body, current: s.slug }));
});

// ------------------------------------------------------------------ 404
write(
  "404.html",
  page({
    rel: "/",
    title: "Página no encontrada | " + BRAND,
    desc: "La página que buscas no existe o cambió de dirección. Vuelve al inicio o explora el catálogo para colegios y empresas.",
    noindex: true,
    current: "",
    body: `<main class="wrap notfound">
      <h1>No encontramos esa página</h1>
      <p class="lead">La dirección no existe o cambió. Puedes volver al inicio o ir directo al catálogo.</p>
      <div class="pdp-actions">
        <a class="btn" href="/">Volver al inicio</a>
        <a class="btn ghost" href="/colegios/">Colegios</a>
        <a class="btn ghost" href="/empresas/">Empresas</a>
      </div>
    </main>`,
  }).replace(/<a class="brand" href="\/\.\/"/, '<a class="brand" href="/"')
);

// ------------------------------------------------------------------ home (index.html)
{
  const f = path.join(ROOT, "index.html");
  let html = fs.readFileSync(f, "utf8");
  const home = abs("");
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": home + "#organization",
        name: BRAND,
        alternateName: ALT_NAME,
        url: home,
        logo: { "@type": "ImageObject", url: abs("assets/img/isotipo.png"), width: 192, height: 192 },
        image: abs(OG_IMAGE),
        description: HOME_DESC,
      },
      {
        "@type": "WebSite",
        "@id": home + "#website",
        url: home,
        name: BRAND,
        inLanguage: "es-CL",
        publisher: { "@id": home + "#organization" },
      },
      {
        "@type": "WebPage",
        "@id": home + "#webpage",
        url: home,
        name: HOME_TITLE,
        description: HOME_DESC,
        inLanguage: "es-CL",
        isPartOf: { "@id": home + "#website" },
        about: { "@id": home + "#organization" },
        primaryImageOfPage: { "@type": "ImageObject", url: abs(OG_IMAGE), width: 1200, height: 630 },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: productUrl(p), name: p.name })),
        },
      },
    ],
  };
  html = inject(
    html,
    "head",
    "    " +
      headCommon({
        title: HOME_TITLE,
        desc: HOME_DESC,
        canonical: home,
        rel: "",
        jsonld: ld,
        preload: '<link rel="preload" as="image" href="assets/img/hero/portada-1.webp" type="image/webp" fetchpriority="high" />',
      })
  );
  html = inject(html, "grid", products.map((p) => card(p, "")).join(""));
  html = html.replace(/(<p class="count" id="count"[^>]*>)[^<]*(<\/p>)/, "$1" + products.length + " productos$2");
  const secBox = (s) =>
    `<a href="${s.slug}/"><h3>${esc(s.h1.split(" para ")[0])} para ${s.word}</h3><p>${esc(
      products.filter((p) => p.sec === s).map((p) => p.cat).filter((c, i, a) => a.indexOf(c) === i).join(", ")
    )}.</p></a>`;
  html = inject(
    html,
    "sectors",
    `<section class="seo-text" aria-labelledby="sectorsT">
        <h2 id="sectorsT">Confección a medida para tu institución</h2>
        <p>
          En ${BRAND} encuentras uniformes, accesorios y artículos de identificación para colegios y empresas: desde poleras,
          polerones, buzos y corbatas hasta insignias, estandartes, banderolas, medallas y trofeos. Cada pedido se personaliza
          con el escudo o logo, los colores y las tallas o medidas de tu institución.
        </p>
        <div class="sector-links">
          ${secBox(SECTORS.Colegios)}
          ${secBox(SECTORS.Empresas)}
        </div>
      </section>`
  );
  fs.writeFileSync(f, html);
}

// ------------------------------------------------------------------ sitemap, robots, manifest
const today = new Date().toISOString().slice(0, 10);
const urls = [
  { loc: abs(""), images: [] },
  ...Object.values(SECTORS).map((s) => ({ loc: abs(s.slug + "/"), images: [] })),
  { loc: abs("contacto/"), images: [] },
  ...products.map((p) => ({ loc: productUrl(p), images: [{ loc: abs(p.img), title: p.name }] })),
];
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (u) =>
      "  <url>\n    <loc>" + u.loc + "</loc>\n    <lastmod>" + today + "</lastmod>\n" +
      u.images.map((i) => "    <image:image>\n      <image:loc>" + i.loc + "</image:loc>\n      <image:title>" + esc(i.title) + "</image:title>\n    </image:image>\n").join("") +
      "  </url>"
  )
  .join("\n")}
</urlset>
`
);
write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + abs("sitemap.xml") + "\n");
write(
  "site.webmanifest",
  JSON.stringify(
    {
      name: BRAND + " · " + TAGLINE,
      short_name: BRAND,
      description: HOME_DESC,
      lang: "es-CL",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: THEME_LIGHT,
      theme_color: BRAND_COLOR,
      icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    null,
    2
  ) + "\n"
);

console.log("SEO generado: " + products.length + " productos, 2 sectores, " + urls.length + " URLs en el sitemap.");
warnings.forEach((w) => console.log("AVISO: " + w));

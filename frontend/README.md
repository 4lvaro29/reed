# newreed · Insumos para colegios y empresas

Sitio estático (HTML + CSS + JavaScript, sin dependencias ni paso de compilación).
Para verlo en local, abre `index.html` en el navegador.

## Estructura

```
newreed/
├── index.html          Estructura de la página (header, portada, catálogo, cotización, footer)
├── css/
│   └── styles.css      Estilos, organizados por secciones (tokens, header, portada, botones, catálogo…)
├── js/
│   ├── data.js         Datos editables: correo de contacto, tallas y productos
│   └── app.js          Lógica: filtros, modales, página de cotización, slider y menú
└── assets/img/
    ├── isotipo.png     Isotipo del header y favicon
    ├── hero/           Imágenes del slider de portada
    └── products/       Fotos de los productos
```

## Tareas frecuentes

- **Conectar el formulario a la API de cotizaciones:** pon la dirección de la API en `apiUrl`
  de `js/data.js` (ej: `"https://api.ejemplo.cl"`, sin barra final). Con `apiUrl` vacío,
  las solicitudes se envían solo por correo. Con la API configurada, el formulario guarda la
  cotización en el servidor; si la API no responde (sin conexión, error del servidor o más de
  10 segundos), el cliente ve un botón "Enviar por correo" con los datos ya cargados.
  La API debe tener este sitio en su variable `CORS_ORIGINS`.
- **Formulario de contacto:** vive en su propia página, `contacto.html` (lógica en
  `js/contacto.js`), a la que lleva el enlace "Contacto" del menú. Tiene nombre, correo y mensaje.
  Por ahora abre la aplicación de correo con el mensaje listo hacia `contactEmail`; no se guarda
  en ningún servidor.
  Como el envío depende de que el cliente pulse "Enviar" en su correo, después de enviar el
  formulario se muestra "Falta enviar tu mensaje" (pendiente) con "Editar mensaje", "Abrir correo
  nuevamente" y "Ya lo envié". Lo mismo ocurre en la cotización cuando se usa el correo; si la
  cotización se guardó en la API, se muestra "Solicitud enviada".
- **Cambiar el correo que recibe las cotizaciones:** `contactEmail` en `js/data.js`.
  También hay un correo de ejemplo en el pie de página de `index.html`.
- **Agregar o editar un producto:** `products` en `js/data.js` (id, name, sector, cat, desc, img).
  Sube la foto a `assets/img/products/` (idealmente vertical 3:4, unos 600×800 px).
  El tipo de formulario de cotización depende de `cat`:
  - Poleras, Polerones, Buzos, Delantales y cotonas → tallas y cantidad por talla.
  - Estandartes y Artículos de premiación → medida y cantidad.
  - Resto → cantidad.
  Esa regla vive en la función `kindOf` de `js/app.js`.
- **Agregar una imagen al slider:** suma un `<img class="slide" ...>` dentro de `.hero` en `index.html`.
  Con 2 o más imágenes aparecen flechas, puntos y cambio automático.
- **Cambiar colores:** variables `--primary`, `--secondary`, `--tertiary`, `--thread`, etc.
  al inicio de `css/styles.css` (hay versión clara y oscura).
- **Tallas disponibles:** `sizes` en `js/data.js`.

## Publicar

Sube la carpeta completa a cualquier hosting estático (Netlify, Vercel, Cloudflare Pages,
GitHub Pages…). El archivo de entrada es `index.html`.

## Pendientes antes de producción

- Reemplazar `contacto@ejemplo.cl` por el correo real.
- La opción "+ Agregar producto" del menú guarda los productos solo en el navegador de quien la usa
  (localStorage), no en el catálogo. Para producción conviene ocultarla o conectarla a un backend.
- Confirmar que se puede mostrar en público el nombre de la placa y el logo del jockey corporativo.

## SEO

Las páginas indexables (`productos/<slug>/`, `colegios/`, `empresas/`), `sitemap.xml`, `robots.txt`,
`site.webmanifest`, `404.html` y el `<head>` del home se **generan** con:

```
node scripts/build-seo.js
```

Ejecútalo cada vez que cambies `js/data.js` (productos y textos) y sube el resultado.
Dominio, nombre y textos del home y de los sectores están al inicio de `scripts/build-seo.js`.
Cada producto necesita un `slug` único y su imagen en `.webp`.
`vercel.json` define URLs limpias, cabeceras de seguridad y caché de `assets/`; en Vercel, el
*Root Directory* del proyecto debe ser `frontend`.

Después de publicar: verifica el dominio en Google Search Console (registro TXT en DonWeb),
envía `https://www.reedconfecciones.cl/sitemap.xml` y haz lo mismo en Bing Webmaster Tools.

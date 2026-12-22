# reed · newreed

Sitio de insumos para colegios y empresas, con un backend que guarda las cotizaciones de los clientes.

```
reed/
├── frontend/   Sitio estático (HTML, CSS y JS sin compilación). Ver frontend/README.md
└── backend/    API de cotizaciones (Node.js, Fastify y SQLite). Ver backend/README.md
```

## Desarrollo local

```bash
# API (puerto 3000)
cd backend && npm install && cp .env.example .env   # completa ADMIN_TOKEN
npm start

# Sitio: abre frontend/index.html en el navegador, o sírvelo con
npx serve frontend
```

Pruebas del backend: `cd backend && npm test`.

## Publicación

Cada carpeta se despliega por separado, indicando su carpeta como directorio raíz del proyecto:

| Parte | Dónde | Directorio raíz |
| --- | --- | --- |
| Sitio | Vercel, Netlify o Cloudflare Pages | `frontend` |
| API | Render, Railway o Fly (necesita disco persistente para SQLite) | `backend` |

Las claves (`ADMIN_TOKEN`) van solo en las variables de entorno del hosting, nunca en el repositorio.

# reed
school and company

Backend para almacenar las cotizaciones que envían los clientes. Node.js 22.13+, Fastify y SQLite.

## Uso

```bash
npm install
cp .env.example .env   # completa ADMIN_TOKEN y CORS_ORIGINS
npm start
```

Pruebas: `npm test`. La base se crea sola en `DB_PATH`.

## API

| Método | Ruta | Acceso | Uso |
| --- | --- | --- | --- |
| POST | `/api/cotizaciones` | Público (10 por minuto por IP) | Guardar una cotización |
| GET | `/api/cotizaciones` | Admin | Listar. Filtros: `estado`, `buscar`, `limite`, `pagina` |
| GET | `/api/cotizaciones/:id` | Admin | Ver una |
| PATCH | `/api/cotizaciones/:id` | Admin | Cambiar `estado` o `nota_interna` |
| GET | `/salud` | Público | Comprobar que la API responde |

Las rutas de admin requieren el encabezado `Authorization: Bearer <ADMIN_TOKEN>`.
El token nunca debe ir en el código del sitio público.

Estados: `nueva`, `en_proceso`, `respondida`, `cerrada`.

### Tipos de cotización

- `tallas`: requiere `tallas` (`[{ "talla": "M", "cantidad": 10 }]`).
- `medida`: requiere `medida` y `cantidad`.
- `simple`: requiere `cantidad`.

`observaciones` es opcional. El total lo calcula el servidor. Los errores llegan como `{ "error": "mensaje" }`.

### Envío desde el sitio

```js
const res = await fetch("https://TU-API/api/cotizaciones", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    correo: "cliente@example.com",
    producto: { id: "p1", nombre: "Polera piqué", sector: "Colegios", categoria: "Poleras" },
    tipo: "tallas",
    tallas: [{ talla: "S", cantidad: 10 }, { talla: "M", cantidad: 15 }],
  }),
});
const data = await res.json();
if (!res.ok) throw new Error(data.error);
```

## Producción

- `DB_PATH` debe apuntar a un disco persistente; en un disco efímero los datos se pierden al redesplegar.
- Respalda la base con `sqlite3 cotizaciones.db ".backup respaldo.db"`.
- Usa HTTPS y ajusta `TRUST_PROXY` si hay un proxy delante.

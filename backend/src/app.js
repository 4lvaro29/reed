import { createHash, timingSafeEqual } from "node:crypto";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { ESTADOS } from "./db.js";

const texto = (maxLength) => ({ type: "string", minLength: 1, maxLength, pattern: "\\S" });
const cantidad = { type: "integer", minimum: 1, maximum: 100000 };

const crearSchema = {
  body: {
    type: "object",
    required: ["correo", "producto", "tipo"],
    properties: {
      correo: { type: "string", maxLength: 254, pattern: "^\\s*[^\\s@]+@[^\\s@]+\\.[^\\s@]+\\s*$" },
      producto: {
        type: "object",
        required: ["id", "nombre", "sector", "categoria"],
        additionalProperties: false, // Fastify descarta los campos extra
        properties: {
          id: texto(64),
          nombre: texto(200),
          sector: texto(60),
          categoria: texto(100),
        },
      },
      tipo: { enum: ["tallas", "medida", "simple"] },
      tallas: {
        type: "array",
        maxItems: 40,
        items: {
          type: "object",
          required: ["talla", "cantidad"],
          properties: { talla: texto(20), cantidad },
        },
      },
      cantidad,
      medida: { type: "string", maxLength: 300 },
      observaciones: { type: "string", maxLength: 2000 },
    },
  },
};
const idParams = {
  type: "object",
  properties: { id: { type: "integer", minimum: 1, maximum: Number.MAX_SAFE_INTEGER } },
};

class InvalidQuote extends Error {
  statusCode = 400;
}

/** Aplica las reglas de cada tipo y calcula el total en el servidor. */
function normalizar(b) {
  const q = {
    correo: b.correo.trim(),
    producto: Object.fromEntries(Object.entries(b.producto).map(([k, v]) => [k, v.trim()])),
    tipo: b.tipo,
    tallas: [],
    medida: null,
    observaciones: b.observaciones?.trim() || null,
  };
  if (b.tipo === "tallas") {
    if (!b.tallas?.length) throw new InvalidQuote("Elige al menos una talla.");
    q.tallas = b.tallas.map((s) => ({ talla: s.talla.trim(), cantidad: s.cantidad }));
    if (new Set(q.tallas.map((s) => s.talla)).size !== q.tallas.length)
      throw new InvalidQuote("Hay tallas repetidas.");
    q.total = q.tallas.reduce((sum, s) => sum + s.cantidad, 0);
    return q;
  }
  if (b.tipo === "medida") {
    q.medida = b.medida?.trim() || null;
    if (!q.medida) throw new InvalidQuote("Indica la medida.");
  }
  if (!b.cantidad) throw new InvalidQuote("Ingresa una cantidad válida (mínimo 1).");
  q.total = b.cantidad;
  return q;
}

const sha256 = (s) => createHash("sha256").update(s).digest();

export async function buildApp({
  store,
  adminToken,
  corsOrigins = [],
  trustProxy = 0,
  maxPorMinuto = 10,
  logger = false,
}) {
  if (!adminToken || adminToken.length < 24)
    throw new Error("ADMIN_TOKEN es obligatorio y debe tener al menos 24 caracteres.");
  const expected = sha256(adminToken);

  const app = Fastify({ logger, trustProxy: trustProxy || false, bodyLimit: 32 * 1024 });
  await app.register(cors, { origin: corsOrigins, methods: ["GET", "POST", "PATCH"] });
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute" });

  app.setErrorHandler((err, req, reply) => {
    const status = err.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 500;
    if (status === 500) req.log.error(err);
    let error = err.message;
    if (status === 500) error = "Error interno. Intenta nuevamente.";
    if (status === 429) error = "Demasiadas solicitudes. Intenta en un minuto.";
    if (err.validation) {
      const campo = err.validation[0].instancePath.slice(1).replaceAll("/", ".");
      const falta = err.validation[0].params?.missingProperty;
      error = falta
        ? `Falta el campo: ${[campo, falta].filter(Boolean).join(".")}`
        : `Valor inválido: ${campo || err.validationContext}`;
    }
    reply.code(status).send({ error });
  });
  app.setNotFoundHandler((req, reply) => reply.code(404).send({ error: "No encontrado." }));

  async function soloAdmin(req, reply) {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1] ?? "";
    if (!timingSafeEqual(sha256(token), expected))
      return reply.code(401).send({ error: "No autorizado." });
  }

  app.get("/salud", async () => ({ ok: true }));

  app.post(
    "/api/cotizaciones",
    {
      schema: crearSchema,
      config: { rateLimit: { max: maxPorMinuto, timeWindow: "1 minute" } },
    },
    async (req, reply) => {
      const { id, total, estado, creada_en } = store.create(normalizar(req.body));
      return reply.code(201).send({ id, total, estado, creada_en });
    },
  );

  app.get(
    "/api/cotizaciones",
    {
      onRequest: soloAdmin,
      schema: {
        querystring: {
          type: "object",
          properties: {
            estado: { enum: ESTADOS },
            buscar: { type: "string", maxLength: 200 },
            limite: { type: "integer", minimum: 1, maximum: 100, default: 20 },
            pagina: { type: "integer", minimum: 1, maximum: 1000000, default: 1 },
          },
        },
      },
    },
    async (req) => store.list(req.query),
  );

  app.get(
    "/api/cotizaciones/:id",
    { onRequest: soloAdmin, schema: { params: idParams } },
    async (req, reply) =>
      store.get(req.params.id) ?? reply.code(404).send({ error: "Cotización no encontrada." }),
  );

  app.patch(
    "/api/cotizaciones/:id",
    {
      onRequest: soloAdmin,
      schema: {
        params: idParams,
        body: {
          type: "object",
          anyOf: [{ required: ["estado"] }, { required: ["nota_interna"] }],
          properties: {
            estado: { enum: ESTADOS },
            nota_interna: { type: "string", maxLength: 5000 },
          },
        },
      },
    },
    async (req, reply) =>
      store.update(req.params.id, req.body) ??
      reply.code(404).send({ error: "Cotización no encontrada." }),
  );

  return app;
}

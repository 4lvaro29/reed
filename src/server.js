import { buildApp } from "./app.js";
import { openStore } from "./db.js";

const env = process.env;
const store = openStore(env.DB_PATH || "./data/cotizaciones.db");
const app = await buildApp({
  store,
  adminToken: env.ADMIN_TOKEN,
  corsOrigins: (env.CORS_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
  trustProxy: Number(env.TRUST_PROXY) || 0,
  logger: true,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, async () => {
    await app.close();
    store.close();
    process.exit(0);
  });
}

await app.listen({ port: Number(env.PORT) || 3000, host: env.HOST || "0.0.0.0" });

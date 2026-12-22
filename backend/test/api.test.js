import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildApp } from "../src/app.js";
import { openStore } from "../src/db.js";

const adminToken = "token-de-prueba-suficientemente-largo";
const headers = { authorization: `Bearer ${adminToken}` };
const url = "/api/cotizaciones";
const producto = { id: "p1", nombre: "Polera piqué", sector: "Colegios", categoria: "Poleras" };
const simple = { correo: "ana@example.com", producto, tipo: "simple", cantidad: 5 };

async function setup(t, opts = {}) {
  const store = openStore(":memory:");
  const app = await buildApp({ store, adminToken, maxPorMinuto: 1000, ...opts });
  t.after(async () => {
    await app.close();
    store.close();
  });
  return {
    app,
    post: (payload) => app.inject({ method: "POST", url, payload }),
    get: (path = "") => app.inject({ url: url + path, headers }),
    patch: (id, payload) => app.inject({ method: "PATCH", url: `${url}/${id}`, headers, payload }),
  };
}

test("guarda una cotización por tallas y calcula el total", async (t) => {
  const { post, get } = await setup(t);
  const tallas = [{ talla: "S", cantidad: 10 }, { talla: "M", cantidad: 15 }];
  const res = await post({ correo: " ana@example.com ", producto, tipo: "tallas", tallas, total: 1 });
  assert.equal(res.statusCode, 201);
  assert.equal(res.json().total, 25);
  const q = (await get(`/${res.json().id}`)).json();
  assert.deepEqual(q.tallas, tallas);
  assert.deepEqual(q.producto, producto);
  assert.equal(q.correo, "ana@example.com");
  assert.equal(q.estado, "nueva");
});

test("guarda cotizaciones por medida y simples", async (t) => {
  const { post, get } = await setup(t);
  const res = await post({
    ...simple, tipo: "medida", medida: "80 x 120 cm", observaciones: "Con mástil", cantidad: 2,
  });
  const q = (await get(`/${res.json().id}`)).json();
  assert.equal(q.medida, "80 x 120 cm");
  assert.equal(q.observaciones, "Con mástil");
  assert.equal(q.total, 2);
  const extra = { ...simple, producto: { ...producto, precio: 100 } };
  assert.equal((await post(extra)).json().total, 5);
});

test("rechaza datos inválidos sin guardar nada", async (t) => {
  const { post, get } = await setup(t);
  const invalid = [
    {},
    { ...simple, correo: "no-es-correo" },
    { ...simple, cantidad: 0 },
    { ...simple, cantidad: 1.5 },
    { ...simple, cantidad: undefined },
    { ...simple, tipo: "otro" },
    { ...simple, producto: { ...producto, nombre: "  " } },
    { ...simple, producto: { id: "p1" } },
    { ...simple, tipo: "medida" },
    { ...simple, tipo: "tallas" },
    { ...simple, tipo: "tallas", tallas: [{ talla: "S", cantidad: 0 }] },
    { ...simple, tipo: "tallas", tallas: [{ talla: "S", cantidad: 1 }, { talla: "S ", cantidad: 2 }] },
  ];
  for (const body of invalid) {
    const res = await post(body);
    assert.equal(res.statusCode, 400, JSON.stringify(body));
    assert.ok(res.json().error);
  }
  assert.equal((await get()).json().total, 0);
});

test("solo el administrador puede leer o modificar", async (t) => {
  const { app, post } = await setup(t);
  const { id } = (await post(simple)).json();
  for (const h of [{}, { authorization: "Bearer incorrecto" }]) {
    for (const req of [
      { url },
      { url: `${url}/${id}` },
      { url: `${url}/${id}`, method: "PATCH", payload: { estado: "cerrada" } },
    ]) {
      assert.equal((await app.inject({ ...req, headers: h })).statusCode, 401);
    }
  }
});

test("lista, filtra, busca y pagina", async (t) => {
  const { post, get, patch } = await setup(t);
  for (const n of ["a_1", "ab1", "c"]) await post({ ...simple, correo: `${n}@example.com` });
  await patch(1, { estado: "respondida" });
  assert.deepEqual((await get("?limite=2")).json().cotizaciones.map((q) => q.id), [3, 2]);
  assert.deepEqual((await get("?limite=2&pagina=2")).json().cotizaciones.map((q) => q.id), [1]);
  assert.equal((await get("?estado=respondida")).json().total, 1);
  assert.equal((await get("?buscar=a_1")).json().total, 1);
  assert.equal((await get("?estado=otra")).statusCode, 400);
});

test("actualiza estado y nota por separado", async (t) => {
  const { post, patch, get } = await setup(t);
  await post(simple);
  await patch(1, { estado: "en_proceso" });
  const q = (await patch(1, { nota_interna: "Llamar el lunes" })).json();
  assert.equal(q.estado, "en_proceso");
  assert.equal(q.nota_interna, "Llamar el lunes");
  assert.equal((await patch(1, { estado: "x" })).statusCode, 400);
  assert.equal((await patch(1, {})).statusCode, 400);
  assert.equal((await patch(99, { estado: "cerrada" })).statusCode, 404);
  assert.equal((await get("/99")).statusCode, 404);
});

test("limita los envíos por IP y restringe CORS", async (t) => {
  const { app, post } = await setup(t, { maxPorMinuto: 2, corsOrigins: ["https://sitio.example"] });
  await post(simple);
  await post(simple);
  assert.equal((await post(simple)).statusCode, 429);
  const origin = async (o) =>
    (await app.inject({ url: "/salud", headers: { origin: o } })).headers["access-control-allow-origin"];
  assert.equal(await origin("https://sitio.example"), "https://sitio.example");
  assert.notEqual(await origin("https://otro.example"), "https://otro.example");
});

test("no arranca sin un token de administrador seguro", async () => {
  await assert.rejects(buildApp({ store: {}, adminToken: "corto" }), /ADMIN_TOKEN/);
});

test("los datos persisten al reabrir la base", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "reed-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const path = join(dir, "sub", "c.db");
  const a = openStore(path);
  const { id } = a.create({
    ...simple, tipo: "tallas", tallas: [{ talla: "M", cantidad: 3 }], medida: null, observaciones: null, total: 3,
  });
  a.close();
  const b = openStore(path);
  assert.equal(b.get(id).tallas[0].cantidad, 3);
  b.close();
});

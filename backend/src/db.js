import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export const ESTADOS = ["nueva", "en_proceso", "respondida", "cerrada"];

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS cotizaciones (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    correo             TEXT NOT NULL,
    producto_id        TEXT NOT NULL,
    producto_nombre    TEXT NOT NULL,
    producto_sector    TEXT NOT NULL,
    producto_categoria TEXT NOT NULL,
    tipo               TEXT NOT NULL CHECK (tipo IN ('tallas', 'medida', 'simple')),
    medida             TEXT,
    observaciones      TEXT,
    total              INTEGER NOT NULL CHECK (total > 0),
    estado             TEXT NOT NULL DEFAULT 'nueva'
                       CHECK (estado IN ('nueva', 'en_proceso', 'respondida', 'cerrada')),
    nota_interna       TEXT,
    creada_en          TEXT NOT NULL,
    actualizada_en     TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cotizacion_tallas (
    cotizacion_id INTEGER NOT NULL REFERENCES cotizaciones(id) ON DELETE CASCADE,
    talla         TEXT NOT NULL,
    cantidad      INTEGER NOT NULL CHECK (cantidad > 0),
    PRIMARY KEY (cotizacion_id, talla)
  );
  CREATE INDEX IF NOT EXISTS idx_cotizaciones_estado ON cotizaciones (estado, id);
`;

export function openStore(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);

  const insertQuote = db.prepare(`
    INSERT INTO cotizaciones
      (correo, producto_id, producto_nombre, producto_sector, producto_categoria,
       tipo, medida, observaciones, total, creada_en, actualizada_en)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertSize = db.prepare(
    "INSERT INTO cotizacion_tallas (cotizacion_id, talla, cantidad) VALUES (?, ?, ?)",
  );
  const selectQuote = db.prepare("SELECT * FROM cotizaciones WHERE id = ?");
  const selectSizes = db.prepare(
    "SELECT talla, cantidad FROM cotizacion_tallas WHERE cotizacion_id = ? ORDER BY rowid",
  );

  function toQuote(row) {
    return {
      id: row.id,
      correo: row.correo,
      producto: {
        id: row.producto_id,
        nombre: row.producto_nombre,
        sector: row.producto_sector,
        categoria: row.producto_categoria,
      },
      tipo: row.tipo,
      tallas: selectSizes.all(row.id).map((s) => ({ ...s })),
      medida: row.medida,
      observaciones: row.observaciones,
      total: row.total,
      estado: row.estado,
      nota_interna: row.nota_interna,
      creada_en: row.creada_en,
      actualizada_en: row.actualizada_en,
    };
  }

  function get(id) {
    const row = selectQuote.get(id);
    return row ? toQuote(row) : null;
  }

  function create(q) {
    const now = new Date().toISOString();
    // Cotización y tallas se guardan juntas o no se guarda nada.
    db.exec("BEGIN IMMEDIATE");
    try {
      const { lastInsertRowid } = insertQuote.run(
        q.correo, q.producto.id, q.producto.nombre, q.producto.sector, q.producto.categoria,
        q.tipo, q.medida, q.observaciones, q.total, now, now,
      );
      for (const s of q.tallas) insertSize.run(lastInsertRowid, s.talla, s.cantidad);
      db.exec("COMMIT");
      return get(lastInsertRowid);
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  function list({ estado, buscar, limite, pagina }) {
    const where = [];
    const params = [];
    if (estado) {
      where.push("estado = ?");
      params.push(estado);
    }
    if (buscar) {
      where.push("(correo LIKE ? ESCAPE '\\' OR producto_nombre LIKE ? ESCAPE '\\')");
      const term = `%${buscar.replace(/[\\%_]/g, "\\$&")}%`;
      params.push(term, term);
    }
    const filter = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const { n } = db.prepare(`SELECT COUNT(*) AS n FROM cotizaciones ${filter}`).get(...params);
    const rows = db
      .prepare(`SELECT * FROM cotizaciones ${filter} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, limite, (pagina - 1) * limite);
    return { total: n, pagina, limite, cotizaciones: rows.map(toQuote) };
  }

  const updateQuote = db.prepare(`
    UPDATE cotizaciones
    SET estado = COALESCE(?, estado), nota_interna = COALESCE(?, nota_interna), actualizada_en = ?
    WHERE id = ?`);
  function update(id, { estado, nota_interna }) {
    updateQuote.run(estado ?? null, nota_interna ?? null, new Date().toISOString(), id);
    return get(id);
  }

  return { create, get, list, update, close: () => db.close() };
}

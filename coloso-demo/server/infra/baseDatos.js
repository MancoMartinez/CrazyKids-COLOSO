// Conexión a PostgreSQL. Con DATABASE_URL usa un servidor (fly.io); sin ella usa PGlite, un PostgreSQL embebido que
// guarda en una carpeta y no necesita instalación. Las dos opciones ofrecen lo mismo: consultar, transaccion y cerrar.
import { mkdirSync, readFileSync } from 'node:fs';

const esquema = readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8');

async function conServidor(url) {
  const { default: pg } = await import('pg');
  // El plan más económico de fly.io pausa la base sin uso y tarda unos segundos en despertar: por eso la espera.
  const pool = new pg.Pool({ connectionString: url, max: 8, connectionTimeoutMillis: 30000 });
  // Una conexión ociosa que se cae no debe tumbar el proceso; la siguiente consulta abre otra.
  pool.on('error', (e) => console.error('Conexión de base de datos cerrada:', e.message));
  return {
    consultar: async (sql, datos) => (await pool.query(sql, datos)).rows,
    ejecutar: (sql) => pool.query(sql),
    async transaccion(tarea) {
      const c = await pool.connect();
      let roto;
      try {
        await c.query('BEGIN');
        const r = await tarea(async (sql, datos) => (await c.query(sql, datos)).rows);
        await c.query('COMMIT');
        return r;
      } catch (e) {
        await c.query('ROLLBACK').catch((x) => (roto = x));
        throw e;
      } finally {
        c.release(roto);
      }
    },
    cerrar: () => pool.end(),
  };
}

async function embebida(carpeta) {
  const { PGlite } = await import('@electric-sql/pglite');
  if (carpeta) mkdirSync(carpeta, { recursive: true });
  const db = await PGlite.create(carpeta || undefined);
  return {
    consultar: async (sql, datos) => (await db.query(sql, datos)).rows,
    ejecutar: (sql) => db.exec(sql),
    transaccion: (tarea) => db.transaction((t) => tarea(async (sql, datos) => (await t.query(sql, datos)).rows)),
    cerrar: () => db.close(),
  };
}

export async function abrirBase({ url, carpeta } = {}) {
  const db = url ? await conServidor(url) : await embebida(carpeta);
  await db.ejecutar(esquema);
  return db;
}

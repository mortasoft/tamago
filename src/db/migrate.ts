import path from "node:path";
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

const MAX_WAIT_MS = 30_000;
const RETRY_DELAY_MS = 1_500;

async function waitForConnection(databaseUrl: string): Promise<mysql.Connection> {
  const deadline = Date.now() + MAX_WAIT_MS;
  let lastError: unknown;

  while (Date.now() < deadline) {
    try {
      const connection = await mysql.createConnection({
        uri: databaseUrl,
        timezone: "Z",
        multipleStatements: true,
      });
      await connection.query("SELECT 1");
      return connection;
    } catch (error) {
      lastError = error;
      console.log("[migrate] Esperando a MariaDB...", (error as Error)?.message ?? error);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }

  throw new Error(
    `No se pudo conectar a MariaDB tras ${MAX_WAIT_MS / 1000}s: ${String(lastError)}`
  );
}

/**
 * Las claves ajenas exigen la misma ordenación de texto en las dos tablas. Si la base de datos tiene otra
 * por defecto (pasa al cambiar de versión o restaurar una copia), las tablas nuevas no podrían apuntar a las de siempre.
 * Solo cambia el valor por defecto de las próximas tablas; las que existen no se tocan.
 */
async function matchCollation(connection: mysql.Connection) {
  const [rows] = await connection.query<mysql.RowDataPacket[]>(
    `SELECT t.table_collation AS ours, s.default_collation_name AS fallback, s.schema_name AS name
     FROM information_schema.tables t JOIN information_schema.schemata s ON s.schema_name = t.table_schema
     WHERE t.table_schema = DATABASE() AND t.table_name = 'users'`
  );
  const row = rows[0];
  if (!row || row.ours === row.fallback || !/^\w+$/.test(row.ours)) return;
  await connection.query(`ALTER DATABASE ${connection.escapeId(row.name)} COLLATE ${row.ours}`);
  console.log(`[migrate] Ordenación por defecto ajustada a ${row.ours}, como las tablas existentes.`);
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL no está definida.");
  }

  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  console.log(`[migrate] Conectando a MariaDB y aplicando migraciones desde ${migrationsFolder}`);

  const connection = await waitForConnection(databaseUrl);
  try {
    await matchCollation(connection);
    const db = drizzle(connection);
    await migrate(db, { migrationsFolder });
    console.log("[migrate] Migraciones aplicadas correctamente.");
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("[migrate] Error fatal:", error);
  process.exit(1);
});

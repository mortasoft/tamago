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

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL no está definida.");
  }

  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  console.log(`[migrate] Conectando a MariaDB y aplicando migraciones desde ${migrationsFolder}`);

  const connection = await waitForConnection(databaseUrl);
  try {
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

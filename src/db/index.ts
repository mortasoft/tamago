import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

type Database = MySql2Database<typeof schema>;

const globalForDb = globalThis as unknown as {
  tamagoPool?: mysql.Pool;
  tamagoDb?: Database;
};

export function getPool(): mysql.Pool {
  if (!globalForDb.tamagoPool) {
    const databaseUrl =
      process.env.DATABASE_URL ?? "mysql://tamago:tamago@localhost:3306/tamago";
    globalForDb.tamagoPool = mysql.createPool({
      uri: databaseUrl,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: "Z",
      enableKeepAlive: true,
    });
  }
  return globalForDb.tamagoPool;
}

export function getDb(): Database {
  if (!globalForDb.tamagoDb) {
    globalForDb.tamagoDb = drizzle(getPool(), { schema, mode: "default" });
  }
  return globalForDb.tamagoDb;
}

export async function pingDatabase(): Promise<void> {
  const pool = getPool();
  await pool.query("SELECT 1");
}

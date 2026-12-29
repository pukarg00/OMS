import { Pool } from "pg";
import { env } from "../config/env";

// Enable SSL when DATABASE_SSL=true or the connection URL specifies sslmode=require
const useSsl =
  env.databaseSsl || env.databaseUrl.includes("sslmode=require");

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

export async function testDatabaseConnection(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("SELECT 1");
  } finally {
    client.release();
  }
}

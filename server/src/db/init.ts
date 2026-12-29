import fs from "fs";
import path from "path";
import { pool } from "./pool";

export async function initializeSchema(): Promise<void> {
  const schemaPath = path.join(__dirname, "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf-8");
  await pool.query(sql);
}

// Allow running directly via `npm run db:init`
if (require.main === module) {
  initializeSchema()
    .then(() => {
      console.log("Database schema initialized successfully.");
    })
    .catch((err) => {
      console.error("Failed to initialize database schema:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}

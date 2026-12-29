import { createApp } from "./app";
import { env } from "./config/env";
import { pool, testDatabaseConnection } from "./db/pool";

async function start() {
  try {
    await testDatabaseConnection();
    console.log("Connected to PostgreSQL successfully.");
  } catch (err) {
    console.error(
      "Warning: Could not connect to PostgreSQL on startup. Check DATABASE_URL in server/.env.",
      err instanceof Error ? err.message : err
    );
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });

  const shutdown = () => {
    console.log("Shutting down server...");
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start();

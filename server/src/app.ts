import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { pool } from "./db/pool";
import authRoutes from "./routes/auth";
import enquiryRoutes from "./routes/enquiries";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  );
  app.use(express.json({ limit: "100kb" }));

  // Friendly root response so visiting port 5000 directly explains where the app lives
  app.get("/", (_req, res) => {
    res.status(200).json({
      message: "Enquiry Manager API is running.",
      health: "/api/health",
      frontend: env.clientUrl,
    });
  });

  // Lightweight health endpoint for verifying server and DB connectivity
  app.get("/api/health", async (_req, res) => {
    try {
      await pool.query("SELECT 1");
      res.status(200).json({ status: "ok", database: "connected" });
    } catch {
      res.status(503).json({ status: "error", database: "disconnected" });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/enquiries", enquiryRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { pool } from "../db/pool";

export interface AuthenticatedAdmin {
  id: number;
  name: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      admin?: AuthenticatedAdmin;
    }
  }
}

interface JwtPayload {
  sub?: string;
  email?: string;
  name?: string;
}

/**
 * Protects admin endpoints by verifying the Bearer JWT in the Authorization header
 * and confirming the admin account still exists in PostgreSQL.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required. Please log in." });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    res.status(401).json({ error: "Authentication token is missing." });
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
    const adminId = Number(payload.sub);

    if (!Number.isSafeInteger(adminId) || adminId <= 0) {
      res.status(401).json({ error: "Invalid authentication token." });
      return;
    }

    const result = await pool.query<AuthenticatedAdmin>(
      "SELECT id, name, email FROM admins WHERE id = $1",
      [adminId]
    );

    if (result.rowCount === 0) {
      res.status(401).json({ error: "Admin account no longer exists." });
      return;
    }

    req.admin = result.rows[0];
    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError || err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: "Invalid or expired session. Please log in again." });
      return;
    }
    next(err);
  }
}

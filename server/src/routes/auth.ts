import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { pool } from "../db/pool";
import { env } from "../config/env";
import { requireAuth } from "../middleware/auth";
import { formatZodErrors, loginSchema } from "../utils/validation";

const router = Router();

interface AdminRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
}

// POST /api/auth/login — public login for seeded admin staff (no sign-up route exists)
router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Please enter a valid email and password.",
        details: formatZodErrors(parsed.error),
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const { password } = parsed.data;

    const result = await pool.query<AdminRow>(
      "SELECT id, name, email, password_hash FROM admins WHERE LOWER(email) = $1",
      [email]
    );

    const admin = result.rows[0];
    if (!admin) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const passwordMatches = await bcrypt.compare(password, admin.password_hash);
    if (!passwordMatches) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const signOptions: SignOptions = {
      expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
    };

    const token = jwt.sign(
      { sub: String(admin.id), email: admin.email, name: admin.name },
      env.jwtSecret,
      signOptions
    );

    res.status(200).json({
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — returns the currently logged-in admin profile
router.get("/me", requireAuth, (req: Request, res: Response) => {
  res.status(200).json({ admin: req.admin });
});

export default router;

import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

function requireEnv(name: string, devFallback: string): string {
  const value = process.env[name]?.trim();
  if (value) {
    return value;
  }
  if (isProduction) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return devFallback;
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction,
  clientUrl: process.env.CLIENT_URL?.trim() || "http://localhost:5173",
  databaseUrl: requireEnv(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/enquiry_manager"
  ),
  databaseSsl: process.env.DATABASE_SSL === "true",
  jwtSecret: requireEnv(
    "JWT_SECRET",
    "dev-only-insecure-secret-change-in-env-file"
  ),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "8h",
  adminName: process.env.ADMIN_NAME?.trim() || "Admin Staff",
  adminEmail: process.env.ADMIN_EMAIL?.trim() || "admin@enquirymanager.local",
  adminPassword: process.env.ADMIN_PASSWORD?.trim() || "ChangeMe123!",
};

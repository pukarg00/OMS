import { NextFunction, Request, Response } from "express";

export class ApiError extends Error {
  statusCode: number;
  details?: Record<string, string>;

  constructor(
    statusCode: number,
    message: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "API endpoint not found." });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Handle malformed JSON request bodies cleanly with 400
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({ error: "Invalid JSON payload." });
    return;
  }

  if (err instanceof ApiError) {
    const body: { error: string; details?: Record<string, string> } = {
      error: err.message,
    };
    if (err.details) {
      body.details = err.details;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error." });
}

import { Router, Request, Response, NextFunction } from "express";
import { pool } from "../db/pool";
import { requireAuth } from "../middleware/auth";
import {
  addNoteSchema,
  createEnquirySchema,
  formatZodErrors,
  listEnquiriesQuerySchema,
  parsePositiveIntId,
  updateStatusSchema,
} from "../utils/validation";

const router = Router();

/** Escape SQL LIKE special characters so user input is matched literally. */
function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

// -----------------------------------------------------------------------------
// PUBLIC ROUTE
// -----------------------------------------------------------------------------

// POST /api/enquiries — create a new customer enquiry (no login required)
// Always stores status as 'New' even if the request body includes another status.
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Please fix the validation errors and try again.",
        details: formatZodErrors(parsed.error),
      });
      return;
    }

    const { name, phone, service, message } = parsed.data;
    const email = parsed.data.email ? parsed.data.email : null;

    const result = await pool.query(
      `INSERT INTO enquiries (name, phone, email, service, message, status)
       VALUES ($1, $2, $3, $4, $5, 'New')
       RETURNING id, name, phone, email, service, message, status,
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [name, phone, email, service, message]
    );

    res.status(201).json({
      message: "Enquiry submitted successfully.",
      enquiry: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

// -----------------------------------------------------------------------------
// PROTECTED ADMIN ROUTES (require valid JWT)
// -----------------------------------------------------------------------------
router.use(requireAuth);

// GET /api/enquiries/summary — total count and count for each status
router.get("/summary", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<{
      total: string;
      new_count: string;
      contacted_count: string;
      won_count: string;
      lost_count: string;
    }>(
      `SELECT
         COUNT(*) AS total,
         COUNT(*) FILTER (WHERE status = 'New') AS new_count,
         COUNT(*) FILTER (WHERE status = 'Contacted') AS contacted_count,
         COUNT(*) FILTER (WHERE status = 'Won') AS won_count,
         COUNT(*) FILTER (WHERE status = 'Lost') AS lost_count
       FROM enquiries`
    );

    const row = result.rows[0];
    res.status(200).json({
      total: Number(row.total),
      New: Number(row.new_count),
      Contacted: Number(row.contacted_count),
      Won: Number(row.won_count),
      Lost: Number(row.lost_count),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/enquiries — newest first, DB search (name/phone), status filter, pagination
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = listEnquiriesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid query parameters.",
        details: formatZodErrors(parsed.error),
      });
      return;
    }

    const { search, status, page, limit } = parsed.data;
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status !== "All") {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    }

    if (search.length > 0) {
      params.push(`%${escapeLikePattern(search)}%`);
      const paramIndex = params.length;
      conditions.push(
        `(e.name ILIKE $${paramIndex} ESCAPE '\\' OR e.phone ILIKE $${paramIndex} ESCAPE '\\')`
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await pool.query<{ total: string }>(
      `SELECT COUNT(*) AS total FROM enquiries e ${whereClause}`,
      params
    );
    const total = Number(countResult.rows[0].total);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const offset = (page - 1) * limit;

    const listParams = [...params, limit, offset];
    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;

    const rowsResult = await pool.query(
      `SELECT
         e.id,
         e.name,
         e.phone,
         e.email,
         e.service,
         e.message,
         e.status,
         e.created_at AS "createdAt",
         e.updated_at AS "updatedAt",
         COUNT(n.id)::int AS "noteCount"
       FROM enquiries e
       LEFT JOIN enquiry_notes n ON n.enquiry_id = e.id
       ${whereClause}
       GROUP BY e.id
       ORDER BY e.created_at DESC, e.id DESC
       LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
      listParams
    );

    res.status(200).json({
      enquiries: rowsResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/enquiries/:id — single enquiry detail with its notes
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "Invalid enquiry ID." });
      return;
    }

    const enquiryResult = await pool.query(
      `SELECT id, name, phone, email, service, message, status,
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM enquiries
       WHERE id = $1`,
      [id]
    );

    if (enquiryResult.rowCount === 0) {
      res.status(404).json({ error: "Enquiry not found." });
      return;
    }

    const notesResult = await pool.query(
      `SELECT id, enquiry_id AS "enquiryId", author_name AS "authorName",
              note, created_at AS "createdAt"
       FROM enquiry_notes
       WHERE enquiry_id = $1
       ORDER BY created_at DESC, id DESC`,
      [id]
    );

    res.status(200).json({
      enquiry: enquiryResult.rows[0],
      notes: notesResult.rows,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/enquiries/:id/status — update enquiry status
router.patch("/:id/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "Invalid enquiry ID." });
      return;
    }

    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid status value.",
        details: formatZodErrors(parsed.error),
      });
      return;
    }

    const result = await pool.query(
      `UPDATE enquiries
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, name, phone, email, service, message, status,
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [parsed.data.status, id]
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: "Enquiry not found." });
      return;
    }

    res.status(200).json({
      message: "Status updated successfully.",
      enquiry: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/enquiries/:id/notes — add a timestamped follow-up note
router.post("/:id/notes", async (req: Request, res: Response, next: NextFunction) => {
  const client = await pool.connect();
  try {
    const id = parsePositiveIntId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "Invalid enquiry ID." });
      return;
    }

    const parsed = addNoteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Invalid note content.",
        details: formatZodErrors(parsed.error),
      });
      return;
    }

    await client.query("BEGIN");

    const enquiryCheck = await client.query(
      "SELECT id FROM enquiries WHERE id = $1",
      [id]
    );
    if (enquiryCheck.rowCount === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: "Enquiry not found." });
      return;
    }

    const authorName = req.admin?.name || "Admin Staff";
    const adminId = req.admin?.id ?? null;

    const noteResult = await client.query(
      `INSERT INTO enquiry_notes (enquiry_id, admin_id, author_name, note)
       VALUES ($1, $2, $3, $4)
       RETURNING id, enquiry_id AS "enquiryId", author_name AS "authorName",
                 note, created_at AS "createdAt"`,
      [id, adminId, authorName, parsed.data.note]
    );

    await client.query(
      "UPDATE enquiries SET updated_at = NOW() WHERE id = $1",
      [id]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Note added successfully.",
      note: noteResult.rows[0],
    });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally {
    client.release();
  }
});

// DELETE /api/enquiries/:id — delete an enquiry (and cascade-delete its notes)
router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parsePositiveIntId(req.params.id);
    if (id === null) {
      res.status(400).json({ error: "Invalid enquiry ID." });
      return;
    }

    const result = await pool.query<{ id: number }>(
      "DELETE FROM enquiries WHERE id = $1 RETURNING id",
      [id]
    );

    if (result.rowCount === 0) {
      res.status(404).json({ error: "Enquiry not found." });
      return;
    }

    res.status(200).json({
      message: "Enquiry deleted successfully.",
      id: result.rows[0].id,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

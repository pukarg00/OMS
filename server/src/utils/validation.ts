import { z } from "zod";

export const ENQUIRY_STATUSES = ["New", "Contacted", "Won", "Lost"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const PHONE_REGEX = /^(97|98)\d{8}$/;

export const createEnquirySchema = z.object({
  name: z
    .string({ required_error: "Name is required." })
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120, "Name cannot exceed 120 characters."),
  phone: z
    .string({ required_error: "Phone number is required." })
    .trim()
    .regex(PHONE_REGEX, "Phone must be 10 digits and start with 97 or 98."),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(255, "Email cannot exceed 255 characters.")
    .optional()
    .or(z.literal("")),
  service: z
    .string({ required_error: "Service is required." })
    .trim()
    .min(2, "Please select or enter a service.")
    .max(120, "Service cannot exceed 120 characters."),
  message: z
    .string({ required_error: "Message is required." })
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(2000, "Message cannot exceed 2000 characters."),
});

export const updateStatusSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES, {
    errorMap: () => ({
      message: "Status must be one of: New, Contacted, Won, Lost.",
    }),
  }),
});

export const addNoteSchema = z.object({
  note: z
    .string({ required_error: "Note text is required." })
    .trim()
    .min(1, "Note cannot be empty.")
    .max(1000, "Note cannot exceed 1000 characters."),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required." })
    .trim()
    .email("Please enter a valid email address."),
  password: z
    .string({ required_error: "Password is required." })
    .min(1, "Password is required."),
});

export const listEnquiriesQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(""),
  status: z
    .enum(["All", ...ENQUIRY_STATUSES])
    .optional()
    .default("All"),
  page: z
    .string()
    .optional()
    .transform((val) => (val === undefined || val === "" ? 1 : Number(val)))
    .refine((n) => Number.isInteger(n) && n >= 1, {
      message: "Page must be a positive integer.",
    }),
  limit: z
    .string()
    .optional()
    .transform((val) => (val === undefined || val === "" ? 10 : Number(val)))
    .refine((n) => Number.isInteger(n) && n >= 1 && n <= 50, {
      message: "Limit must be an integer between 1 and 50.",
    }),
});

export function parsePositiveIntId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const details: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!details[key]) {
      details[key] = issue.message;
    }
  }
  return details;
}

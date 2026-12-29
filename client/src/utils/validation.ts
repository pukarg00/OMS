import { CreateEnquiryPayload } from "../types";

export const PHONE_REGEX = /^(97|98)\d{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type FieldErrors = Partial<Record<keyof CreateEnquiryPayload, string>>;

export function validateEnquiryForm(values: CreateEnquiryPayload): FieldErrors {
  const errors: FieldErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = "Name is required.";
  } else if (name.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  } else if (name.length > 120) {
    errors.name = "Name cannot exceed 120 characters.";
  }

  const phone = values.phone.trim();
  if (!phone) {
    errors.phone = "Phone number is required.";
  } else if (!PHONE_REGEX.test(phone)) {
    errors.phone = "Phone must be 10 digits and start with 97 or 98.";
  }

  const email = (values.email ?? "").trim();
  if (email.length > 0) {
    if (!EMAIL_REGEX.test(email)) {
      errors.email = "Please enter a valid email address.";
    } else if (email.length > 255) {
      errors.email = "Email cannot exceed 255 characters.";
    }
  }

  const service = values.service.trim();
  if (!service) {
    errors.service = "Please select a service.";
  }

  const message = values.message.trim();
  if (!message) {
    errors.message = "Message is required.";
  } else if (message.length < 10) {
    errors.message = "Message must be at least 10 characters.";
  } else if (message.length > 2000) {
    errors.message = "Message cannot exceed 2000 characters.";
  }

  return errors;
}

export function validateLoginForm(email: string, password: string): {
  email?: string;
  password?: string;
} {
  const errors: { email?: string; password?: string } = {};
  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  }
  return errors;
}

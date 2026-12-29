export const ENQUIRY_STATUSES = ["New", "Contacted", "Won", "Lost"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];
export type EnquiryStatusFilter = "All" | EnquiryStatus;

export const SERVICE_OPTIONS = [
  "Web Development",
  "Mobile App",
  "UI/UX Design",
  "Digital Marketing",
  "Consulting",
  "Other",
] as const;

export interface AdminUser {
  id: number;
  name: string;
  email: string;
}

export interface Enquiry {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  service: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
  noteCount?: number;
}

export interface EnquiryNote {
  id: number;
  enquiryId: number;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface EnquirySummary {
  total: number;
  New: number;
  Contacted: number;
  Won: number;
  Lost: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface EnquiryListResponse {
  enquiries: Enquiry[];
  pagination: PaginationMeta;
}

export interface EnquiryDetailResponse {
  enquiry: Enquiry;
  notes: EnquiryNote[];
}

export interface CreateEnquiryPayload {
  name: string;
  phone: string;
  email?: string;
  service: string;
  message: string;
}

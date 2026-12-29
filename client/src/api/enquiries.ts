import {
  CreateEnquiryPayload,
  Enquiry,
  EnquiryDetailResponse,
  EnquiryListResponse,
  EnquiryNote,
  EnquiryStatus,
  EnquiryStatusFilter,
  EnquirySummary,
} from "../types";
import { apiRequest } from "./client";

export function createEnquiry(
  payload: CreateEnquiryPayload
): Promise<{ message: string; enquiry: Enquiry }> {
  return apiRequest<{ message: string; enquiry: Enquiry }>("/enquiries", {
    method: "POST",
    body: JSON.stringify({
      name: payload.name.trim(),
      phone: payload.phone.trim(),
      email: payload.email?.trim() || "",
      service: payload.service.trim(),
      message: payload.message.trim(),
    }),
  });
}

export function fetchEnquirySummary(): Promise<EnquirySummary> {
  return apiRequest<EnquirySummary>("/enquiries/summary", {
    method: "GET",
    auth: true,
  });
}

export interface ListEnquiriesParams {
  search?: string;
  status?: EnquiryStatusFilter;
  page?: number;
  limit?: number;
}

export function fetchEnquiries(
  params: ListEnquiriesParams
): Promise<EnquiryListResponse> {
  const query = new URLSearchParams();
  if (params.search && params.search.trim().length > 0) {
    query.set("search", params.search.trim());
  }
  if (params.status && params.status !== "All") {
    query.set("status", params.status);
  }
  if (params.page) {
    query.set("page", String(params.page));
  }
  if (params.limit) {
    query.set("limit", String(params.limit));
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiRequest<EnquiryListResponse>(`/enquiries${suffix}`, {
    method: "GET",
    auth: true,
  });
}

export function fetchEnquiryDetail(id: number): Promise<EnquiryDetailResponse> {
  return apiRequest<EnquiryDetailResponse>(`/enquiries/${id}`, {
    method: "GET",
    auth: true,
  });
}

export function updateEnquiryStatus(
  id: number,
  status: EnquiryStatus
): Promise<{ message: string; enquiry: Enquiry }> {
  return apiRequest<{ message: string; enquiry: Enquiry }>(
    `/enquiries/${id}/status`,
    {
      method: "PATCH",
      auth: true,
      body: JSON.stringify({ status }),
    }
  );
}

export function addEnquiryNote(
  id: number,
  note: string
): Promise<{ message: string; note: EnquiryNote }> {
  return apiRequest<{ message: string; note: EnquiryNote }>(
    `/enquiries/${id}/notes`,
    {
      method: "POST",
      auth: true,
      body: JSON.stringify({ note: note.trim() }),
    }
  );
}

export function deleteEnquiry(
  id: number
): Promise<{ message: string; id: number }> {
  return apiRequest<{ message: string; id: number }>(`/enquiries/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

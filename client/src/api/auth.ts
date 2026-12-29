import { AdminUser } from "../types";
import { apiRequest } from "./client";

export interface LoginResponse {
  token: string;
  admin: AdminUser;
}

export function loginAdmin(email: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function fetchCurrentAdmin(): Promise<{ admin: AdminUser }> {
  return apiRequest<{ admin: AdminUser }>("/auth/me", {
    method: "GET",
    auth: true,
  });
}

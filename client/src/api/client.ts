const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "/api"
).replace(/\/$/, "");

export const TOKEN_STORAGE_KEY = "enquiry_manager_token";

export class ApiClientError extends Error {
  status: number;
  details?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { auth = false, headers, ...rest } = options;
  const requestHeaders = new Headers(headers);

  if (rest.body && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: requestHeaders,
    });
  } catch {
    throw new ApiClientError(
      0,
      "Unable to reach the server. Please check that the backend is running and try again."
    );
  }

  let data: Record<string, unknown> | null = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth && onUnauthorized) {
      onUnauthorized();
    }
    const message =
      (typeof data?.error === "string" && data.error) ||
      `Request failed with status ${response.status}.`;
    const details =
      data?.details && typeof data.details === "object"
        ? (data.details as Record<string, string>)
        : undefined;
    throw new ApiClientError(response.status, message, details);
  }

  return data as T;
}

export type Guest = {
  id: string;
  createdAt: string;
  expiresAt: string;
};

type ApiEnvelope<T> = { data: T };

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const apiBase = (import.meta.env.VITE_API_URL ?? "http://localhost:4000").replace(/\/$/, "");

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "The TypeMaster API could not be reached.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code ?? "REQUEST_FAILED",
      payload?.error?.message ?? "The request could not be completed.",
    );
  }
  return payload as T;
}

export async function getGuest(): Promise<Guest> {
  const result = await request<ApiEnvelope<Guest>>("/api/v1/guest/me");
  return result.data;
}

export async function createGuest(): Promise<Guest> {
  const result = await request<ApiEnvelope<Guest>>("/api/v1/guest", { method: "POST", body: "{}" });
  return result.data;
}

export async function getHealth() {
  return request<ApiEnvelope<{ status: string; database: string; timestamp: string }>>("/api/v1/health");
}

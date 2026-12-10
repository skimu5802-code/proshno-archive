import { messages } from "@/lib/messages";

export interface ApiErrorShape {
  code: string;
  message: string;
  details?: unknown;
}

interface ApiEnvelope<T> {
  data?: T;
  error?: ApiErrorShape;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: ApiErrorShape;
}

async function request<T>(url: string, init: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, init);
    const payload = (await response.json()) as ApiEnvelope<T>;
    return { ok: response.ok, data: payload.data, error: payload.error };
  } catch {
    return { ok: false, error: { code: "NETWORK", message: messages.errors.internal } };
  }
}

export function postJson<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  return request<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function getJson<T>(url: string): Promise<ApiResult<T>> {
  return request<T>(url, { method: "GET" });
}

export function patchJson<T>(url: string, body: unknown): Promise<ApiResult<T>> {
  return request<T>(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function deleteJson<T>(url: string): Promise<ApiResult<T>> {
  return request<T>(url, { method: "DELETE" });
}

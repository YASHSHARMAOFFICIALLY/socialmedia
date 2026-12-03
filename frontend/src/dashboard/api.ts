"use client";

import useSWR, { type SWRConfiguration } from "swr";
import { apiUrl } from "@/lib/site";

// Signed-in API calls. The session is Better Auth's httpOnly cookie on the API host, so every call
// sends credentials. Responses use the backend envelope: { data, meta? } or { error: { code, message } }.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const UNREACHABLE = "Can't reach PostRally right now. Check your connection and try again.";

async function readError(response: Response): Promise<ApiError> {
  try {
    const body: { error?: { code?: string; message?: string } } = await response.json();
    const code = body.error?.code ?? "HTTP_ERROR";
    const message = body.error?.message ?? `The server answered ${response.status}.`;
    return new ApiError(response.status, code, message);
  } catch {
    return new ApiError(response.status, "HTTP_ERROR", `The server answered ${response.status}.`);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiUrl}${path}`, { ...init, credentials: "include" });
  } catch {
    throw new ApiError(0, "UNREACHABLE", UNREACHABLE);
  }
  if (!response.ok) {
    throw await readError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const body: { data: T } = await response.json();
  return body.data;
}

/** GET with SWR caching. `null` path = don't fetch yet (e.g. no workspace chosen). */
export function useApi<T>(path: string | null, options?: SWRConfiguration<T, ApiError>) {
  return useSWR<T, ApiError>(path, (p: string) => request<T>(p), {
    revalidateOnFocus: true,
    shouldRetryOnError: (error) => error.status === 0 || error.status >= 500,
    ...options,
  });
}

/** POST/PUT/PATCH/DELETE with a JSON body. Throws ApiError with the server's message. */
export function send<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method };
  if (body !== undefined) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  return request<T>(path, init);
}

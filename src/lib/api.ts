const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly method: string,
    readonly path: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
}

function authHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("ph:token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, method: string, body?: unknown, options: ApiRequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  const callerAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", callerAbort, { once: true });
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      signal: controller.signal,
      headers: {
        ...authHeaders(),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    let data: unknown = undefined;
    if (text) {
      try {
        data = JSON.parse(text) as unknown;
      } catch {
        if (response.ok) throw new ApiError(`${method} ${path}: server returned invalid JSON`, response.status, method, path);
      }
    }
    if (!response.ok) {
      const detail = typeof data === "object" && data !== null && "error" in data && typeof data.error === "string"
        ? data.error
        : response.statusText || "Request failed";
      if (response.status === 401 && !path.startsWith("/auth/login") && !path.startsWith("/auth/signup")) {
        window.dispatchEvent(new Event("propertyhub:unauthorized"));
      }
      throw new ApiError(`${method} ${path}: ${detail}`, response.status, method, path);
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      throw new ApiError(options.signal?.aborted ? "Request cancelled" : "Request timed out", null, method, path);
    }
    throw new ApiError("Network error. Check your connection and try again.", null, method, path);
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener("abort", callerAbort);
  }
}

export function apiGet<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  return request<T>(path, "GET", undefined, options);
}
export function apiPost<T>(path: string, body: unknown, options?: ApiRequestOptions): Promise<T> {
  return request<T>(path, "POST", body, options);
}
export function apiPatch<T>(path: string, body: unknown, options?: ApiRequestOptions): Promise<T> {
  return request<T>(path, "PATCH", body, options);
}
export function apiDelete(path: string, options?: ApiRequestOptions): Promise<void> {
  return request<void>(path, "DELETE", undefined, options);
}

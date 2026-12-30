import {
  clearSession,
  getTokens,
  saveTokens,
  type Tokens,
} from "@/src/services/session";

const HOST = (
  process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.81:8000"
).replace(/\/+$/, "");
const BASE_URL = `${HOST}/api/v1`;
const TIMEOUT_MS = 15000;

type ErrorBody = Record<string, unknown>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: ErrorBody,
  ) {
    super(firstMessage(body.detail) ?? `Request failed (${status})`);
    this.name = "ApiError";
  }

  /** The first message for a field, as the API words it. */
  field(name: string) {
    return firstMessage(this.body[name]);
  }
}

export class NetworkError extends Error {
  name = "NetworkError";
}

function firstMessage(value: unknown): string | undefined {
  const message = Array.isArray(value) ? value[0] : value;
  return typeof message === "string" ? message : undefined;
}

/** A message for errors that don't belong to a field. */
export function getErrorMessage(error: unknown) {
  if (error instanceof NetworkError) {
    return "Can't reach the server. Check your connection and try again.";
  }
  if (error instanceof ApiError) {
    const message = error.field("non_field_errors") ?? error.field("detail");
    if (message) return message;
  }
  return "Something went wrong. Please try again.";
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: object;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Reads the body of a successful response that isn't JSON. */
  read?: (response: Response) => Promise<unknown>;
}

async function send<T>(
  path: string,
  { method = "GET", body, timeoutMs = TIMEOUT_MS, signal, read }: RequestOptions,
  access?: string,
): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  // fetch() sets the type of a form itself, because it includes the multipart boundary.
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";
  if (access) headers.Authorization = `Bearer ${access}`;

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  signal?.addEventListener("abort", abort);
  if (signal?.aborted) abort();
  let response: Response;
  let text: string;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: isForm ? body : body && JSON.stringify(body),
      signal: controller.signal,
    });
    if (read && response.ok) return (await read(response)) as T;
    text = await response.text();
  } catch {
    throw new NetworkError("Network request failed");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }

  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    // A proxy or a server crash can answer with HTML.
    throw new ApiError(response.status, {});
  }
  if (!response.ok) {
    throw new ApiError(response.status, (data ?? {}) as ErrorBody);
  }
  return data as T;
}

/** For endpoints marked Public in docs/api-spec.md. Never sends a token. */
export function publicRequest<T>(path: string, options: RequestOptions = {}) {
  return send<T>(path, options);
}

let refreshing: Promise<void> | null = null;

// Each refresh token works once, so requests that expire together must share one refresh.
function refreshSession() {
  refreshing ??= rotateTokens().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function rotateTokens() {
  const refresh = getTokens()?.refresh;
  if (!refresh) return;

  // The user may sign out, or in to another account, before the server answers.
  const isCurrent = () => getTokens()?.refresh === refresh;
  try {
    const next = await publicRequest<Tokens>("/auth/refresh/", {
      method: "POST",
      body: { refresh },
    });
    if (isCurrent()) await saveTokens(next);
  } catch (error) {
    // Only a rejected token ends the session. After a network failure the old token is kept and tried again.
    if (error instanceof ApiError && error.status === 401 && isCurrent()) {
      await clearSession({ expired: true });
    }
    throw error;
  }
}

/** Sends the access token if there is one, and refreshes it once if it has expired. */
export async function request<T>(path: string, options: RequestOptions = {}) {
  const access = getTokens()?.access;
  try {
    return await send<T>(path, options, access);
  } catch (error) {
    const expired =
      error instanceof ApiError &&
      error.status === 401 &&
      error.body.code === "token_not_valid";
    if (!expired || !access) throw error;

    // Another request may have refreshed the token while this one was in flight.
    if (getTokens()?.access === access) await refreshSession();
    const next = getTokens()?.access;
    if (!next) throw error;
    return send<T>(path, options, next);
  }
}

// Garage Log: one small wrapper around fetch() for every call to the Django API.
// It adds the login token, sends JSON or file uploads, turns errors into readable
// messages, and tells the page when the free server is slow to wake up.

const DEFAULT_API_URL = "http://localhost:8000/project/api";

// Set VITE_API_URL (see .env.example) to point at the deployed API.
export const API_URL = (
  (import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API_URL
).replace(/\/+$/, "");

// ---------------------------------------------------------------- the token
const TOKEN_KEY = "garage-log-token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Called when the API says our token is no longer valid, so the app can log out.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

// ------------------------------------------------------ "server is waking up"
// Render's free plan sleeps when idle and can take up to a minute to wake.
// If any request takes longer than a few seconds, the banner shows.
const SLOW_AFTER_MS = 4000;
let slowRequests = 0;
const slowListeners = new Set<(slow: boolean) => void>();

function changeSlow(delta: number): void {
  slowRequests += delta;
  slowListeners.forEach((listener) => listener(slowRequests > 0));
}

export function subscribeSlow(listener: (slow: boolean) => void): () => void {
  slowListeners.add(listener);
  return () => {
    slowListeners.delete(listener);
  };
}

// ------------------------------------------------------------------- errors
export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown) {
    super(`Request failed with status ${status}`);
    this.status = status;
    this.data = data;
  }
}

function prettyField(name: string): string {
  const text = name.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Turn whatever went wrong into a list of messages we can show the user.
// Django REST Framework errors look like {"field": ["message"]}.
export function errorMessages(err: unknown): string[] {
  if (err instanceof ApiError) {
    if (err.data && typeof err.data === "object") {
      const messages: string[] = [];
      for (const [field, value] of Object.entries(err.data as Record<string, unknown>)) {
        const text = Array.isArray(value) ? value.join(" ") : String(value);
        messages.push(field === "non_field_errors" || field === "detail" ? text : `${prettyField(field)}: ${text}`);
      }
      if (messages.length > 0) return messages;
    }
    return [`The server returned an error (${err.status}).`];
  }
  if (err instanceof TypeError) {
    return ["Can't reach the server. Check your connection and try again."];
  }
  return ["Something went wrong."];
}

// ------------------------------------------------------------------ request
interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown; // a plain object (sent as JSON) or FormData (sent as a file upload)
  auth?: boolean; // false for signup and login
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;

  const headers: Record<string, string> = {};
  const token = getToken();
  if (auth && token) headers.Authorization = `Token ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body; // the browser sets the multipart boundary itself
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let markedSlow = false;
  const timer = setTimeout(() => {
    markedSlow = true;
    changeSlow(1);
  }, SLOW_AFTER_MS);

  try {
    const response = await fetch(`${API_URL}${path}`, { method, headers, body: payload });
    if (response.status === 204) return undefined as T;

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 401 && auth) onUnauthorized?.();
      throw new ApiError(response.status, data);
    }
    return data as T;
  } finally {
    clearTimeout(timer);
    if (markedSlow) changeSlow(-1);
  }
}

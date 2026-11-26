/** Tiny typed client for the LitigationOS API. */

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const TOKEN_KEY = "access_token";
const EMAIL_KEY = "litos_email";
const UNAUTHORIZED_EVENT = "litos:unauthorized";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getEmail(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(EMAIL_KEY);
}

export function setSession(token: string, email?: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
  if (email) window.localStorage.setItem(EMAIL_KEY, email);
}

export function clearSession(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(EMAIL_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Options = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: BodyInit;
  json?: unknown;
  signal?: AbortSignal;
};

function errorMessage(payload: unknown, status: number): string {
  if (payload && typeof payload === "object" && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((d) => (typeof d === "object" && d && "msg" in d ? String((d as { msg: unknown }).msg) : String(d)))
        .join("; ");
    }
  }
  if (status === 401) return "Your session expired. Please sign in again.";
  if (status === 403) return "You do not have permission to do that.";
  if (status === 404) return "Not found.";
  if (status >= 500) return "The server ran into an error. Check the logs.";
  return `Request failed (${status}).`;
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body = opts.body;
  if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? (body ? "POST" : "GET"),
      headers,
      body,
      signal: opts.signal,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Cannot reach the API. Is the backend running?", 0);
  }

  if (res.status === 401) {
    clearSession();
    if (typeof window !== "undefined") window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }

  if (!res.ok) {
    let payload: unknown = null;
    try {
      payload = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(errorMessage(payload, res.status), res.status);
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/* ---------- domain types (mirror the backend responses) ---------- */

export type CaseStatus = "OPEN" | "ARCHIVED" | string;

export type LegalCase = {
  id: string;
  title: string;
  description: string | null;
  jurisdiction: string | null;
  case_number: string | null;
  status: CaseStatus;
  court: string | null;
  created_at: string;
  updated_at: string;
};

export type DocStatus = "UPLOADED" | "PROCESSING" | "READY" | "FAILED" | string;

export type DocumentItem = {
  id: string;
  case_id: string;
  filename: string;
  mime_type: string;
  object_key: string;
  file_hash: string;
  upload_date: string;
  processing_status: DocStatus;
};

export type DraftStatus = "DRAFT" | "REVIEW" | "APPROVED" | "REJECTED" | string;

export type DraftItem = {
  id: string;
  kind: string;
  body: string;
  status: DraftStatus;
  created_at: string;
};

export type Party = {
  id: string;
  name: string;
  role: string;
  email: string | null;
  phone: string | null;
};

export type TimelineEvent = {
  id: string;
  case_id: string;
  event_date: string;
  title: string;
  description: string | null;
  verification_status: string;
  sources: { provenance_id: string; document_id: string; page: number | null }[];
};

export type Deadline = {
  id: string;
  due_date: string;
  description: string | null;
  status: "PROPOSED" | "APPROVED" | "COMPLETED" | "MISSED" | string;
};

export type Issue = {
  id: string;
  title: string;
  question: string;
  status: string;
  arguments: { id: string; argument_type: string; statement: string }[];
  claims: { id: string; statement: string; verification_status: string; sources: unknown[] }[];
  missing: string[];
};

export type AgentTask = {
  id: string;
  case_id: string;
  instruction: string;
  role: string | null;
  status: string;
  output: string | null;
};

export type AgentEvent = { id: string; kind: string; message: string; at: string };

export type Dashboard = {
  upcoming_deadlines: {
    id: string;
    case_id: string;
    due_date: string;
    description: string | null;
    status: string;
  }[];
  inbox_review_count: number;
  recent_agent_tasks: {
    id: string;
    case_id: string;
    instruction: string;
    status: string;
    created_at: string;
  }[];
};

export type LogEntry = {
  ts: string;
  level: string;
  scope: string;
  event: string;
  [key: string]: unknown;
};

export type Health = {
  status: "ok" | "degraded" | string;
  db: string;
  redis: string;
  s3: string;
};

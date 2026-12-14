import type { AuthResponse, Profile, WorkspaceData, WorkspaceDocument } from "@/lib/types";

const API_BASE = (import.meta.env["VITE_API_BASE_URL"] ?? "/api").replace(/\/$/, "");
const TOKEN_KEY = "docusci_access_token";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY) ?? "";
}

export function saveAccessToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function readError(response: Response) {
  try {
    const body = (await response.json()) as { detail?: unknown; message?: unknown };
    const detail = body.detail ?? body.message;
    if (typeof detail === "string") return detail;
  } catch {
    // The generic message below is safer than returning an HTML error page.
  }
  if (response.status === 401) return "Votre session a expiré. Reconnectez-vous.";
  return "La demande n’a pas abouti. Vérifiez les informations saisies puis réessayez.";
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) throw new ApiError(await readError(response), response.status);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function signIn(email: string, password: string) {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

export function signUp(email: string, displayName: string, password: string) {
  return apiRequest<AuthResponse>("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, display_name: displayName, password }),
  });
}

export function forgotPassword(email: string) {
  return apiRequest<{ message: string; reset_url?: string | null }>("/auth/forgot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export function resetPassword(token: string, password: string) {
  return apiRequest<{ message: string }>("/auth/reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
}

export function loadWorkspace() {
  return apiRequest<WorkspaceData>("/workspace");
}

export function updateProfile(displayName: string) {
  return apiRequest<Profile>("/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ display_name: displayName }),
  });
}

export function uploadDocument(file: File) {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<WorkspaceDocument>("/documents", { method: "POST", body });
}

export function removeDocument(documentId: string) {
  return apiRequest<void>(`/documents/${documentId}`, { method: "DELETE" });
}

interface StreamCallbacks {
  onDelta: (text: string) => void;
  onDone: (sources: WorkspaceData["messages"][number]["sources"]) => void;
  signal: AbortSignal;
}

export async function streamChat(question: string, callbacks: StreamCallbacks) {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ question }),
    signal: callbacks.signal,
  });
  if (!response.ok) throw new ApiError(await readError(response), response.status);
  if (!response.body) throw new Error("La réponse diffusée n’est pas prise en charge par ce navigateur.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const processBlock = (block: string) => {
    let event = "";
    let data = "";
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) event = line.slice(6).trim();
      if (line.startsWith("data:")) data += line.slice(5).trim();
    }
    if (!data) return;
    const payload = JSON.parse(data) as { text?: string; sources?: WorkspaceData["messages"][number]["sources"]; message?: string };
    if (event === "delta" && payload.text) callbacks.onDelta(payload.text);
    if (event === "done") callbacks.onDone(payload.sources ?? []);
    if (event === "error") throw new Error(payload.message ?? "La réponse n’a pas pu être terminée.");
  };

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done }).replaceAll("\r\n", "\n");
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) processBlock(block);
    if (done) break;
  }
  if (buffer.trim()) processBlock(buffer);
}

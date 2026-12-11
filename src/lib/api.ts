export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const WS_URL = API_URL.replace(/^http/, "ws");

/**
 * Fetch against the API with the session cookie attached. The web client no
 * longer keeps a bearer token in localStorage, so every authenticated call
 * must opt into credentials.
 */
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API_URL}${path}`;
  return fetch(url, { ...init, credentials: "include" });
}

export async function fetchWsTicket(roomCode: string): Promise<string | null> {
  try {
    const res = await apiFetch("/api/ws-ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomCode }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ticket?: unknown };
    return typeof data.ticket === "string" && data.ticket.length > 0
      ? data.ticket
      : null;
  } catch {
    return null;
  }
}

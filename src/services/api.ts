// Centralized API service with automatic auth header, base url, and error handling
export type ApiOptions = RequestInit & { retry?: number };

const DEFAULT_RETRY = 0;

const getBase = () => (import.meta as any).env?.VITE_API_BASE || "";

async function handleResponse(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiFetch(endpoint: string, options: ApiOptions = {}) {
  const base = getBase();
  const url = `${base.replace(/\/$/, "")}${endpoint.startsWith("/") ? endpoint : "/" + endpoint}`;
  const token = typeof window !== "undefined" ? localStorage.getItem("vogue_token") : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const retry = options.retry ?? DEFAULT_RETRY;
  let attempt = 0;
  while (true) {
    attempt++;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, { ...options, headers, credentials: "include", signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) {
        const body = await handleResponse(res);
        const msg = (body && (body.message || body.error)) || res.statusText;
        const error = new Error(msg as string);
        (error as any).status = res.status;
        (error as any).body = body;
        throw error;
      }
      return await handleResponse(res);
    } catch (err) {
      if (attempt > retry) throw err;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    } finally {
      clearTimeout(timeout);
    }
  }
}

export default apiFetch;

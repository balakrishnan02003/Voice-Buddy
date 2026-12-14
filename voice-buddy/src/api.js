// Calls to our own backend. The login session travels in an httpOnly cookie.
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

async function request(method, path, body) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !path.startsWith("/auth")) onSessionExpired();
    throw new Error(data?.error || "Can't reach the server. Please try again.");
  }
  return data;
}

export const api = {
  me: () => request("GET", "/auth/me"),
  signup: (details) => request("POST", "/auth/signup", details),
  login: (details) => request("POST", "/auth/login", details),
  logout: () => request("POST", "/auth/logout"),
  chats: () => request("GET", "/chats"),
  createChat: (message) => request("POST", "/chats", { message }),
  sendMessage: (id, message) => request("POST", `/chats/${id}/messages`, { message }),
  generate: (id, format) => request("POST", `/chats/${id}/generate`, { format }),
  renameChat: (id, title) => request("PATCH", `/chats/${id}`, { title }),
  deleteChat: (id) => request("DELETE", `/chats/${id}`),
  edit: (content, instructions) => request("POST", "/edit", { content, instructions }),
  presets: () => request("GET", "/presets"),
  savePreset: (format, preset) => request("PUT", `/presets/${encodeURIComponent(format)}`, preset),
};

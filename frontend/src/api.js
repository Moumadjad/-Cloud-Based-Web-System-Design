const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  me: (token) => request("/auth/me", { token }),

  subjects: () => request("/subjects"),

  tutors: (subjectId) => request(`/tutors${subjectId ? `?subjectId=${subjectId}` : ""}`),
  myTutorProfiles: (token) => request("/tutors/mine", { token }),
  upsertTutorProfile: (token, payload) =>
    request("/tutors", { method: "POST", body: payload, token }),
  deleteTutorProfile: (token, id) => request(`/tutors/${id}`, { method: "DELETE", token }),

  createSession: (token, payload) => request("/sessions", { method: "POST", body: payload, token }),
  mySessions: (token) => request("/sessions/mine", { token }),
  updateSessionStatus: (token, id, status) =>
    request(`/sessions/${id}/status`, { method: "PATCH", body: { status }, token }),
  leaveReview: (token, id, payload) =>
    request(`/sessions/${id}/review`, { method: "POST", body: payload, token }),

  stats: () => request("/stats"),
};

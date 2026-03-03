const API_ROOT = `${window.location.protocol}//${window.location.hostname}:8000/api/v1`;
const TODO_BASE = import.meta.env.VITE_API_BASE_URL || `${API_ROOT}/todos`;
const AUTH_BASE = `${API_ROOT}/auth`;

const TOKEN_KEY = "todo_access_token";
const CSRF_KEY = "todo_csrf_token";
const USER_KEY = "todo_user";

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function getCsrf() {
  return localStorage.getItem(CSRF_KEY);
}

function saveSession(data) {
  localStorage.setItem(TOKEN_KEY, data.access_token);
  localStorage.setItem(CSRF_KEY, data.csrf_token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(CSRF_KEY);
  localStorage.removeItem(USER_KEY);
}

function getCurrentUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function request(base, path = "", options = {}) {
  const method = options.method || "GET";
  const token = getToken();
  const csrf = getCsrf();
  const headers = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase()) && csrf) {
    headers["X-CSRF-Token"] = csrf;
  }

  const response = await fetch(`${base}${path}`, {
    ...options,
    method,
    headers,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

export const authService = {
  register: (payload) => request(AUTH_BASE, "/register", { method: "POST", body: JSON.stringify(payload) }),
  login: async (payload) => {
    const data = await request(AUTH_BASE, "/login", { method: "POST", body: JSON.stringify(payload) });
    saveSession(data);
    return data;
  },
  me: () => request(AUTH_BASE, "/me"),
  logout: () => clearSession(),
  getCurrentUser,
  isAuthenticated: () => Boolean(getToken()),
};

export const todoService = {
  getAll: (params) => request(TODO_BASE, `/${buildQuery(params)}`),
  getOne: (id) => request(TODO_BASE, `/${id}`),
  create: (payload) => request(TODO_BASE, "/", { method: "POST", body: JSON.stringify(payload) }),
  update: (id, payload) => request(TODO_BASE, `/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  remove: (id) => request(TODO_BASE, `/${id}`, { method: "DELETE" }),
  uploadAttachment: (id, file) => {
    const formData = new FormData();
    formData.append("file", file);
    return request(TODO_BASE, `/${id}/upload`, { method: "POST", body: formData });
  },
  websocketUrl: `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.hostname}:8000/api/v1/todos/ws`,
};

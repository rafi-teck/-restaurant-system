const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

function getToken() {
  return localStorage.getItem("token");
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `অনুরোধ ব্যর্থ হয়েছে (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  login: (email, password) => request("/api/auth/login", { method: "POST", body: { email, password } }),
  getMenu: () => request("/api/menu"),
  placePublicOrder: (payload) => request("/api/public/orders", { method: "POST", body: payload }),

  getOrders: (status) => request(`/api/orders${status ? `?status=${status}` : ""}`, { auth: true }),
  updateOrderStatus: (id, status) =>
    request(`/api/orders/${id}/status`, { method: "PATCH", body: { status }, auth: true }),

  getTables: () => request("/api/tables", { auth: true }),
  createTable: (label) => request("/api/tables", { method: "POST", body: { label }, auth: true }),

  createMenuCategory: (name, sortOrder) =>
    request("/api/menu/categories", { method: "POST", body: { name, sortOrder }, auth: true }),
  createMenuItem: (payload) => request("/api/menu/items", { method: "POST", body: payload, auth: true }),
  updateMenuItem: (id, payload) => request(`/api/menu/items/${id}`, { method: "PUT", body: payload, auth: true }),
  deleteMenuItem: (id) => request(`/api/menu/items/${id}`, { method: "DELETE", auth: true }),

  getUsers: () => request("/api/users", { auth: true }),
  createUser: (payload) => request("/api/users", { method: "POST", body: payload, auth: true }),
};

export { API_URL, getToken };

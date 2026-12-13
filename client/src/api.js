// All HTTP communication with the server lives in this file.
// The base URL is empty by default: the dev proxy (Vite) or Nginx forwards /api to Node.
// For a public deployment (frontend on Vercel, backend on Render) set VITE_API_URL
// to the backend address, for example https://dealdesk-api.onrender.com
import { demoRequest } from "./demo/demoServer.js";

// True only for the Vercel build (VITE_DEMO=true): there is no server there,
// so requests are answered by the in-browser demo server instead.
export const DEMO = (import.meta.env || {}).VITE_DEMO === "true"; // import.meta.env only exists inside Vite
export const API_URL = (((import.meta.env || {}).VITE_API_URL) || "").replace(/\/+$/, ""); // "" = same origin

// Core helper: sends a request, attaches the JWT, throws if the server says no.
async function request(path, method = "GET", body) {
  const token = localStorage.getItem("token");
  if (DEMO) return demoRequest(path, method, body);

  const response = await fetch(API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ----- auth -----
export const register = (form) => request("/api/auth/register", "POST", form);
export const login = (form) => request("/api/auth/login", "POST", form);
export const getMe = () => request("/api/auth/me");
export const getTeam = () => request("/api/auth/team");
export const forgotPassword = (email) => request("/api/auth/forgot-password", "POST", { email });
export const resetPassword = (token, password) => request(`/api/auth/reset-password/${token}`, "POST", { password });

// ----- generic CRUD: resource is "properties", "clients" or "viewings" -----
export const list = (resource) => request(`/api/${resource}`);
export const create = (resource, body) => request(`/api/${resource}`, "POST", body);
export const update = (resource, id, body) => request(`/api/${resource}/${id}`, "PUT", body);
export const remove = (resource, id) => request(`/api/${resource}/${id}`, "DELETE");
export const getMatches = (resource, id) => request(`/api/${resource}/${id}/matches`);

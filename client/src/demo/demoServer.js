// DEMO MODE: a tiny pretend server that runs inside the browser.
// It is used only when the app is built with VITE_DEMO=true (the Vercel deployment).
// It answers the same URLs as the real Node API and returns the same shapes of data,
// so every React page works unchanged. Data is kept in this browser's localStorage.
import { isMatch } from "./matching.js";

const KEY = "dealdesk-demo";
const AGENCY = "demo estates";

// ---------- fake WebSocket: same on/off/disconnect methods as a Socket.io client ----------
const listeners = {};
export const demoSocket = {
  on: (event, fn) => (listeners[event] = [...(listeners[event] || []), fn]),
  off: (event, fn) => (listeners[event] = (listeners[event] || []).filter((f) => f !== fn)),
  disconnect: () => {},
};
// "Broadcast" to every listener, just like the server does to an agency room.
const emit = (event, data) => setTimeout(() => (listeners[event] || []).forEach((fn) => fn(data)), 0);

// ---------- storage ----------
const day = 86400000;
const when = (days, hour) => new Date(new Date().setHours(hour, 0, 0, 0) + days * day).toISOString();

function seed() {
  const base = { agency: AGENCY, createdBy: "u1" };
  return {
    users: [
      { _id: "u1", name: "Ayesha Khan", email: "manager@demo.com", password: "demo1234", agency: AGENCY, role: "manager" },
      { _id: "u2", name: "Bilal Ahmed", email: "agent@demo.com", password: "demo1234", agency: AGENCY, role: "agent" },
    ],
    properties: [
      { ...base, _id: "p1", title: "5 Marla house, DHA Phase 6", purpose: "sale", type: "house", city: "Lahore", area: "DHA", price: 24500000, bedrooms: 3, status: "available" },
      { ...base, _id: "p2", title: "2-bed apartment, Gulberg", purpose: "rent", type: "apartment", city: "Lahore", area: "Gulberg", price: 85000, bedrooms: 2, status: "available" },
      { ...base, _id: "p3", title: "1 Kanal plot, Bahria Town", purpose: "sale", type: "plot", city: "Islamabad", area: "Bahria", price: 31000000, bedrooms: 0, status: "under_offer" },
    ],
    clients: [
      { ...base, _id: "c1", name: "Usman Tariq", phone: "0300-1234567", purpose: "sale", type: "house", city: "Lahore", budgetMin: 15000000, budgetMax: 26000000, minBedrooms: 3, status: "active", notes: "Wants a quiet street" },
      { ...base, _id: "c2", name: "Sara Malik", phone: "0321-7654321", purpose: "rent", type: "apartment", city: "Lahore", budgetMin: 0, budgetMax: 100000, minBedrooms: 2, status: "new", notes: "" },
    ],
    viewings: [
      { ...base, _id: "v1", property: "p1", client: "c1", date: when(1, 16), status: "scheduled", note: "Bring the title papers" },
    ],
  };
}

let db = null; // loaded the first time it is needed
function load() {
  if (!db) {
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
    if (!db) db = seed();
  }
  return db;
}
const save = () => localStorage.setItem(KEY, JSON.stringify(db));
let counter = Date.now();
const newId = () => `d${counter++}`;

// ---------- helpers ----------
class HttpError extends Error {
  constructor(message) { super(message); }
}
const fail = (message) => { throw new HttpError(message); };

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, agency: u.agency, role: u.role });

function currentUser() {
  const token = localStorage.getItem("token") || "";
  const user = load().users.find((u) => `demo-${u._id}` === token);
  return user || fail("Not logged in");
}

// What each resource accepts (the same whitelist idea as the real server).
const RESOURCES = {
  properties: { fields: ["title", "purpose", "type", "city", "area", "price", "bedrooms", "status"], numbers: ["price", "bedrooms"], required: { title: "Title", purpose: "Purpose", type: "Type", city: "City", price: "Price" } },
  clients: { fields: ["name", "phone", "purpose", "type", "city", "budgetMin", "budgetMax", "minBedrooms", "status", "notes"], numbers: ["budgetMin", "budgetMax", "minBedrooms"], required: { name: "Name", phone: "Phone", purpose: "Purpose", type: "Type", city: "City" } },
  viewings: { fields: ["property", "client", "date", "note", "status"], numbers: [], required: { property: "Property", client: "Client", date: "Date" } },
};

// Keep only allowed fields and turn numeric text into numbers.
function pick(body, rule) {
  const out = {};
  rule.fields.forEach((f) => { if (body[f] !== undefined) out[f] = rule.numbers.includes(f) ? Number(body[f]) : body[f]; });
  return out;
}

// Viewings show the property and client details, not just their ids.
function populate(resource, doc) {
  if (resource !== "viewings") return doc;
  const d = load();
  return { ...doc, property: d.properties.find((p) => p._id === doc.property) || null, client: d.clients.find((c) => c._id === doc.client) || null };
}

const canModify = (user, doc) => user.role === "manager" || doc.createdBy === user._id;

// After a property or client is saved: tell the agency if there is a match.
function alertMatches(resource, doc) {
  const d = load();
  if (resource === "properties") {
    const clients = d.clients.filter((c) => isMatch(doc, c));
    if (clients.length) emit("match:found", { property: doc, clients });
  }
  if (resource === "clients") {
    const properties = d.properties.filter((p) => isMatch(p, doc));
    if (properties.length) emit("match:found", { client: doc, properties });
  }
}

const eventName = { properties: "property", clients: "client", viewings: "viewing" };

// ---------- the fake API ----------
export async function demoRequest(path, method = "GET", body = {}) {
  const d = load();
  const parts = path.replace("/api/", "").split("/"); // e.g. ["properties", "p1", "matches"]

  // ----- auth -----
  if (parts[0] === "auth") {
    if (parts[1] === "login") {
      const user = d.users.find((u) => u.email === body.email && u.password === body.password);
      if (!user) fail("Wrong email or password");
      return { token: `demo-${user._id}`, user: publicUser(user) };
    }
    if (parts[1] === "register") {
      if (!body.name || !body.email || !body.agency) fail("Name, email and agency are required");
      if ((body.password || "").length < 6) fail("Password must be at least 6 characters");
      if (d.users.some((u) => u.email === body.email)) fail("Email is already registered");
      const agency = body.agency.trim().toLowerCase();
      const role = d.users.some((u) => u.agency === agency) ? "agent" : "manager";
      const user = { _id: newId(), name: body.name, email: body.email, password: body.password, agency, role };
      d.users.push(user);
      save();
      return { token: `demo-${user._id}`, user: publicUser(user) };
    }
    if (parts[1] === "forgot-password") {
      const user = d.users.find((u) => u.email === (body.email || "").trim().toLowerCase());
      const reply = { message: "If that email is registered, a reset link has been created." };
      if (!user) return reply;
      const token = newId() + Math.random().toString(36).slice(2); // demo only: not secure
      d.resets = { ...d.resets, [token]: { userId: user._id, expires: Date.now() + 15 * 60 * 1000 } };
      save();
      // There is no email in the demo, so the link is returned and shown on screen.
      return { ...reply, demoLink: `/reset-password/${token}` };
    }
    if (parts[1] === "reset-password") {
      const reset = (d.resets || {})[parts[2]];
      if (!reset || reset.expires < Date.now()) fail("Reset link is invalid or has expired");
      if ((body.password || "").length < 6) fail("Password must be at least 6 characters");
      d.users.find((u) => u._id === reset.userId).password = body.password;
      delete d.resets[parts[2]]; // the link works only once
      save();
      return { message: "Password updated. You can now log in." };
    }
    const user = currentUser();
    if (parts[1] === "me") return { user: publicUser(user) };
    if (parts[1] === "team") {
      if (user.role !== "manager") fail("Managers only");
      return d.users.filter((u) => u.agency === user.agency).map(({ _id, name, email, role }) => ({ _id, name, email, role }));
    }
  }

  // ----- properties / clients / viewings (CRUD) -----
  const [resource, id, extra] = parts;
  const rule = RESOURCES[resource];
  if (!rule) fail("Not found");
  const user = currentUser();
  const mine = d[resource].filter((x) => x.agency === user.agency); // agency separation

  // MATCHES: who wants this property / which properties fit this client
  if (extra === "matches") {
    const doc = mine.find((x) => x._id === id) || fail("Not found");
    return resource === "properties" ? d.clients.filter((c) => c.agency === user.agency && isMatch(doc, c)) : d.properties.filter((p) => p.agency === user.agency && isMatch(p, doc));
  }

  if (method === "GET") return mine.map((x) => populate(resource, x));

  if (method === "POST") {
    const data = pick(body, rule);
    Object.entries(rule.required).forEach(([f, label]) => { if (data[f] === undefined || data[f] === "" || Number.isNaN(data[f])) fail(`${label} is required`); });
    if (data.price < 0) fail("Price cannot be negative");
    const doc = { status: resource === "properties" ? "available" : resource === "clients" ? "new" : "scheduled", bedrooms: 0, budgetMin: 0, budgetMax: 0, minBedrooms: 0, ...data, _id: newId(), agency: user.agency, createdBy: user._id };
    if (resource === "viewings") {
      const ok = d.properties.some((p) => p._id === data.property && p.agency === user.agency) && d.clients.some((c) => c._id === data.client && c.agency === user.agency);
      if (!ok) fail("Property or client not found in your agency");
    }
    d[resource].unshift(doc);
    save();
    emit(`${eventName[resource]}:created`, populate(resource, doc));
    alertMatches(resource, doc);
    return populate(resource, doc);
  }

  const doc = mine.find((x) => x._id === id) || fail("Not found");

  if (method === "PUT") {
    if (!canModify(user, doc)) fail("Only the creator or a manager can change this");
    const allowed = resource === "viewings" ? { ...rule, fields: ["date", "status", "note"] } : rule; // viewing's property/client cannot be swapped
    Object.assign(doc, pick(body, allowed));
    save();
    emit(`${eventName[resource]}:updated`, populate(resource, doc));
    alertMatches(resource, doc);
    return populate(resource, doc);
  }

  if (method === "DELETE") {
    if (!canModify(user, doc)) fail("Only the creator or a manager can delete this");
    d[resource] = d[resource].filter((x) => x._id !== id);
    save();
    emit(`${eventName[resource]}:deleted`, { _id: id });
    return { _id: id };
  }

  fail("Not found");
}

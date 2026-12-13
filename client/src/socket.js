import { io } from "socket.io-client";
import { DEMO, API_URL } from "./api.js";
import { demoSocket } from "./demo/demoServer.js";

// Opens one WebSocket connection, authenticated with the same JWT as the HTTP API.
export function connectSocket() {
  if (DEMO) return demoSocket; // no server on Vercel: use the in-browser stand-in
  return io(API_URL || undefined, { auth: { token: localStorage.getItem("token") } }); // API_URL empty = same origin
}

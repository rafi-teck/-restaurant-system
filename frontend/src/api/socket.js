import { io } from "socket.io-client";
import { API_URL, getToken } from "./client";

let socket = null;

// Call once after login. Reuses the same connection across pages.
export function getSocket() {
  if (socket) return socket;
  socket = io(API_URL, {
    auth: { token: getToken() },
    autoConnect: true,
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

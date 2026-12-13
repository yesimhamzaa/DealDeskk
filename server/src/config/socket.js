const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

let io; // one shared Socket.io instance for the whole server

// Creates the WebSocket server on top of the HTTP server.
function initSocket(httpServer, clientOrigin) {
  io = new Server(httpServer, { cors: { origin: clientOrigin } });

  // Middleware: runs once per connection. Rejects sockets without a valid JWT.
  io.use(async (socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id);
      if (!user) throw new Error("no user");
      socket.agency = user.agency;
      next();
    } catch (err) {
      next(new Error("Not authenticated"));
    }
  });

  // Every connected user joins a "room" named after their agency.
  io.on("connection", (socket) => socket.join(`agency:${socket.agency}`));

  return io;
}

// Sends an event to every connected user of one agency (used by the controllers).
function emitToAgency(agency, event, data) {
  if (io) io.to(`agency:${agency}`).emit(event, data);
}

module.exports = { initSocket, emitToAgency };

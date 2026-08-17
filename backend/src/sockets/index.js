const { verifyToken } = require("../utils/jwt");

// Staff clients connect with their JWT and join the "staff" room so they
// receive order:new / order:updated broadcasts in real time.
function initSockets(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("অথেনটিকেশন প্রয়োজন"));
    try {
      socket.user = verifyToken(token);
      next();
    } catch (err) {
      next(new Error("টোকেন মেয়াদোত্তীর্ণ"));
    }
  });

  io.on("connection", (socket) => {
    socket.join("staff");
    console.log(`[socket] ${socket.user.name} (${socket.user.role}) connected`);

    socket.on("disconnect", () => {
      console.log(`[socket] ${socket.user.name} disconnected`);
    });
  });
}

module.exports = { initSockets };

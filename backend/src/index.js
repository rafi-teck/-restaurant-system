require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const menuRoutes = require("./routes/menu");
const tableRoutes = require("./routes/tables");
const userRoutes = require("./routes/users");
const { publicRouter: publicOrderRoutes, staffRouter: staffOrderRoutes } = require("./routes/orders");
const { initSockets } = require("./sockets");

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CORS_ORIGINS || "").split(",").filter(Boolean);
const io = new Server(server, {
  cors: { origin: allowedOrigins.length ? allowedOrigins : "*" },
});
app.set("io", io);

app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : "*" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.get('/', (req, res) => res.send('Server is running successfully!'));
app.use("/api/auth", authRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/users", userRoutes);
app.use("/api", publicOrderRoutes);       // POST /api/public/orders
app.use("/api/orders", staffOrderRoutes); // GET /api/orders, PATCH /api/orders/:id/status

// generic error handler — keeps stack traces out of API responses
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "সার্ভার সমস্যা হয়েছে" });
});

initSockets(io);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`API + sockets running on port ${PORT}`);
});

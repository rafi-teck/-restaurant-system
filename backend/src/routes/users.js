const express = require("express");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const { requireAuth, requireRole } = require("../middleware/auth");

const prisma = new PrismaClient();
const router = express.Router();

// Only the OWNER can create/manage staff accounts and assign roles
router.use(requireAuth, requireRole("OWNER"));

// GET /api/users
router.get("/", async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  res.json(users);
});

// POST /api/users — create a MANAGER or KITCHEN account
router.post("/", async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password || !["MANAGER", "KITCHEN"].includes(role)) {
    return res.status(400).json({ error: "name, email, password, role (MANAGER/KITCHEN) আবশ্যক" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role },
    select: { id: true, name: true, email: true, role: true },
  });
  res.status(201).json(user);
});

// PATCH /api/users/:id — deactivate a staff account
router.patch("/:id", async (req, res) => {
  const { isActive } = req.body || {};
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { ...(isActive !== undefined && { isActive }) },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });
  res.json(user);
});

module.exports = router;

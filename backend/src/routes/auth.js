const express = require("express");
const bcrypt = require("bcryptjs");
const { PrismaClient } = require("@prisma/client");
const { signToken } = require("../utils/jwt");

const prisma = new PrismaClient();
const router = express.Router();

// POST /api/auth/login  { email, password }  -> staff only (owner/manager/kitchen)
router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "ইমেইল ও পাসওয়ার্ড দিন" });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    return res.status(401).json({ error: "ভুল ইমেইল বা পাসওয়ার্ড" });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "ভুল ইমেইল বা পাসওয়ার্ড" });
  }

  const token = signToken(user);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

module.exports = router;

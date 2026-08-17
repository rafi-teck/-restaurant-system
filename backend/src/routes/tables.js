const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { v4: uuidv4 } = require("uuid");
const { requireAuth, requireRole } = require("../middleware/auth");

const prisma = new PrismaClient();
const router = express.Router();

router.use(requireAuth, requireRole("OWNER", "MANAGER"));

// GET /api/tables — list all tables with their QR ordering link
router.get("/", async (req, res) => {
  const tables = await prisma.restaurantTable.findMany({ orderBy: { label: "asc" } });
  const base = process.env.CUSTOMER_APP_URL || "http://localhost:5173";
  const withLinks = tables.map((t) => ({ ...t, orderUrl: `${base}/order/${t.qrToken}` }));
  res.json(withLinks);
});

// POST /api/tables — create a new table, generates a unique QR token
router.post("/", async (req, res) => {
  const { label } = req.body || {};
  if (!label) return res.status(400).json({ error: "টেবিলের নাম দিন" });
  const qrToken = `${label.toLowerCase().replace(/\s+/g, "-")}-${uuidv4().slice(0, 8)}`;
  const table = await prisma.restaurantTable.create({ data: { label, qrToken } });
  res.status(201).json(table);
});

// PATCH /api/tables/:id — activate/deactivate or rename
router.patch("/:id", async (req, res) => {
  const { label, isActive } = req.body || {};
  const table = await prisma.restaurantTable.update({
    where: { id: req.params.id },
    data: {
      ...(label !== undefined && { label }),
      ...(isActive !== undefined && { isActive }),
    },
  });
  res.json(table);
});

module.exports = router;

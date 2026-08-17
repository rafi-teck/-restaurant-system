const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { requireAuth, requireRole } = require("../middleware/auth");

const prisma = new PrismaClient();
const router = express.Router();

// GET /api/menu — public, used by the customer QR ordering page and staff dashboards
router.get("/", async (req, res) => {
  const categories = await prisma.menuCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: { items: { orderBy: { name: "asc" } } },
  });
  res.json(categories);
});

// Everything below requires OWNER or MANAGER
router.use(requireAuth, requireRole("OWNER", "MANAGER"));

// POST /api/menu/categories
router.post("/categories", async (req, res) => {
  const { name, sortOrder } = req.body || {};
  if (!name) return res.status(400).json({ error: "ক্যাটাগরির নাম দিন" });
  const cat = await prisma.menuCategory.create({ data: { name, sortOrder: sortOrder ?? 0 } });
  res.status(201).json(cat);
});

// POST /api/menu/items
router.post("/items", async (req, res) => {
  const { categoryId, name, price, imageUrl } = req.body || {};
  if (!categoryId || !name || price == null) {
    return res.status(400).json({ error: "categoryId, name, price আবশ্যক" });
  }
  const item = await prisma.menuItem.create({
    data: { categoryId, name, price, imageUrl: imageUrl || null },
  });
  res.status(201).json(item);
});

// PUT /api/menu/items/:id  (edit price, name, availability)
router.put("/items/:id", async (req, res) => {
  const { name, price, isAvailable, imageUrl } = req.body || {};
  const item = await prisma.menuItem.update({
    where: { id: req.params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(price !== undefined && { price }),
      ...(isAvailable !== undefined && { isAvailable }),
      ...(imageUrl !== undefined && { imageUrl }),
    },
  });
  res.json(item);
});

// DELETE /api/menu/items/:id
router.delete("/items/:id", async (req, res) => {
  await prisma.menuItem.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

module.exports = router;

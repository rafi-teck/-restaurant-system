const express = require("express");
const { PrismaClient } = require("@prisma/client");
const { z } = require("zod");
const { requireAuth, requireRole } = require("../middleware/auth");

const prisma = new PrismaClient();
const router = express.Router();

const VAT_RATE = 0.05;
const SERVICE_RATE = 0.10;

const placeOrderSchema = z.object({
  qrToken: z.string(),
  note: z.string().optional(),
  items: z
    .array(
      z.object({
        menuItemId: z.string(),
        qty: z.number().int().min(1),
      })
    )
    .min(1),
});

// POST /api/public/orders — PUBLIC, called from the customer's QR menu page (no login)
router.post("/public/orders", async (req, res) => {
  const parsed = placeOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "অর্ডার ফরম্যাট সঠিক নয়", details: parsed.error.flatten() });
  }
  const { qrToken, items, note } = parsed.data;

  const table = await prisma.restaurantTable.findUnique({ where: { qrToken } });
  if (!table || !table.isActive) {
    return res.status(404).json({ error: "টেবিল খুঁজে পাওয়া যায়নি বা সক্রিয় নয়" });
  }

  // fetch current menu items server-side — never trust price from the client
  const menuItemIds = items.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({ where: { id: { in: menuItemIds } } });
  const menuMap = Object.fromEntries(menuItems.map((m) => [m.id, m]));

  for (const i of items) {
    const m = menuMap[i.menuItemId];
    if (!m || !m.isAvailable) {
      return res.status(400).json({ error: `আইটেম বর্তমানে অনুপলব্ধ` });
    }
  }

  const subtotal = items.reduce((sum, i) => sum + menuMap[i.menuItemId].price * i.qty, 0);
  const vat = Math.round(subtotal * VAT_RATE);
  const service = Math.round(subtotal * SERVICE_RATE);
  const total = subtotal + vat + service;

  const order = await prisma.order.create({
    data: {
      tableId: table.id,
      subtotal,
      vat,
      service,
      total,
      note: note || null,
      items: {
        create: items.map((i) => ({
          menuItemId: i.menuItemId,
          nameSnap: menuMap[i.menuItemId].name,
          priceSnap: menuMap[i.menuItemId].price,
          qty: i.qty,
        })),
      },
    },
    include: { items: true, table: true },
  });

  // broadcast to every connected staff dashboard / kitchen display in real time
  const io = req.app.get("io");
  io.to("staff").emit("order:new", order);

  res.status(201).json(order);
});

// ---- Everything below requires staff login ----
const staffRouter = express.Router();
staffRouter.use(requireAuth);

// GET /api/orders?status=PENDING — staff view, optional status filter
staffRouter.get("/", async (req, res) => {
  const { status } = req.query;
  const orders = await prisma.order.findMany({
    where: status ? { status } : { status: { not: "SERVED" } },
    include: { items: true, table: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(orders);
});

// PATCH /api/orders/:id/status — kitchen updates PENDING -> IN_KITCHEN -> READY -> SERVED
staffRouter.patch("/:id/status", requireRole("OWNER", "MANAGER", "KITCHEN"), async (req, res) => {
  const { status } = req.body || {};
  const allowed = ["PENDING", "IN_KITCHEN", "READY", "SERVED", "CANCELLED"];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: "অবৈধ স্ট্যাটাস" });
  }
  const order = await prisma.order.update({
    where: { id: req.params.id },
    data: { status },
    include: { items: true, table: true },
  });

  const io = req.app.get("io");
  io.to("staff").emit("order:updated", order);

  res.json(order);
});

module.exports = { publicRouter: router, staffRouter };

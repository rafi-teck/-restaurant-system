const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const prisma = new PrismaClient();

async function main() {
  // 1. Owner account — CHANGE THIS PASSWORD after first login in production
  const ownerPasswordHash = await bcrypt.hash("ChangeMe123!", 10);
  const owner = await prisma.user.upsert({
    where: { email: "owner@restaurant.com" },
    update: {},
    create: {
      name: "Owner",
      email: "owner@restaurant.com",
      passwordHash: ownerPasswordHash,
      role: "OWNER",
    },
  });

  const kitchenPasswordHash = await bcrypt.hash("Kitchen123!", 10);
  await prisma.user.upsert({
    where: { email: "kitchen@restaurant.com" },
    update: {},
    create: {
      name: "Kitchen Staff",
      email: "kitchen@restaurant.com",
      passwordHash: kitchenPasswordHash,
      role: "KITCHEN",
    },
  });

  // 2. A few tables, each with a unique QR token
  const tableLabels = ["Table 1", "Table 2", "Table 3", "Table 4"];
  for (const label of tableLabels) {
    await prisma.restaurantTable.upsert({
      where: { qrToken: label.replace(" ", "-").toLowerCase() },
      update: {},
      create: { label, qrToken: `${label.replace(" ", "-").toLowerCase()}-${uuidv4().slice(0, 6)}` },
    });
  }

  // 3. Sample menu
  const starters = await prisma.menuCategory.create({ data: { name: "Starters", sortOrder: 1 } });
  const mains = await prisma.menuCategory.create({ data: { name: "Main Course", sortOrder: 2 } });
  const drinks = await prisma.menuCategory.create({ data: { name: "Drinks", sortOrder: 3 } });

  await prisma.menuItem.createMany({
    data: [
      { categoryId: starters.id, name: "Chicken Samosa", price: 80 },
      { categoryId: starters.id, name: "Fish Cutlet", price: 120 },
      { categoryId: mains.id, name: "Kacchi Biryani", price: 320 },
      { categoryId: mains.id, name: "Chicken Roast", price: 280 },
      { categoryId: drinks.id, name: "Borhani", price: 60 },
      { categoryId: drinks.id, name: "Lassi", price: 80 },
    ],
  });

  console.log("Seed complete. Owner login: owner@restaurant.com / ChangeMe123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

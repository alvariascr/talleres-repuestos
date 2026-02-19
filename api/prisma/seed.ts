import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("admin123", 10);

  await prisma.user.create({
    data: {
      email: "admin@demo.com",
      name: "Super Admin",
      password: passwordHash,
      role: "SUPER_ADMIN",
    },
  });

  const store1 = await prisma.store.create({
    data: {
      name: "Repuestos CR Centro",
      address: "San José, Costa Rica",
      phone: "8888-1111",
    },
  });

  const store2 = await prisma.store.create({
    data: {
      name: "AutoPartes Heredia",
      address: "Heredia, Costa Rica",
      phone: "8888-2222",
    },
  });

  await prisma.product.createMany({
    data: [
      { name: "Batería 12V 600A", priceCrc: 65000, stock: 10, storeId: store1.id },
      { name: "Aceite 10W-30 1L", priceCrc: 7500, stock: 50, storeId: store1.id },
      { name: "Pastillas de freno delanteras", priceCrc: 32000, stock: 15, storeId: store1.id },
      { name: "Filtro de aire", priceCrc: 9500, stock: 25, storeId: store1.id },

      { name: "Bujías NGK", priceCrc: 4500, stock: 40, storeId: store2.id },
      { name: "Amortiguador delantero", priceCrc: 48000, stock: 8, storeId: store2.id },
      { name: "Filtro de aceite", priceCrc: 6000, stock: 30, storeId: store2.id },
      { name: "Batería 12V 750A", priceCrc: 72000, stock: 5, storeId: store2.id },
    ],
  });

  await prisma.service.createMany({
    data: [
      { name: "Cambio de aceite", durationM: 45, storeId: store1.id },
      { name: "Alineado y balanceo", durationM: 60, storeId: store1.id },
      { name: "Revisión general", durationM: 30, storeId: store2.id },
      { name: "Escaneo computarizado", durationM: 20, storeId: store2.id },
    ],
  });

  console.log("Seed ejecutado correctamente 🚀");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

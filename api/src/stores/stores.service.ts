import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class StoresService {
  constructor(private prisma: PrismaService) {}

  async listStores() {
    return this.prisma.store.findMany({
      where: { active: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        address: true,
        phone: true,
        lat: true,
        lng: true,
        active: true,
        createdAt: true,
      },
    });
  }

  async listStoreProducts(storeId: string) {
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
      select: { id: true, active: true },
    });

    if (!store || !store.active) {
      throw new NotFoundException("Tienda no encontrada");
    }

    return this.prisma.product.findMany({
      where: { storeId, active: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        sku: true,
        priceCrc: true,
        stock: true,
        imageUrl: true,
        active: true,
        createdAt: true,
      },
    });
  }
}

import { BadRequestException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  async createOrder(
    userId: string,
    input: { storeId: string; items: { productId: string; qty: number }[] },
  ) {
    if (!userId) throw new BadRequestException("Usuario no autenticado");
    if (!input.storeId) throw new BadRequestException("storeId requerido");
    if (!input.items?.length) throw new BadRequestException("Carrito vacío");

    const products = await this.prisma.product.findMany({
      where: {
        id: { in: input.items.map((i) => i.productId) },
        storeId: input.storeId,
        active: true,
      },
      select: { id: true, name: true, stock: true, priceCrc: true },
    });

    if (products.length !== input.items.length) {
      throw new BadRequestException("Productos inválidos o no pertenecen a la tienda");
    }

    for (const it of input.items) {
      if (it.qty <= 0) throw new BadRequestException("Cantidad inválida");
      const p = products.find((x) => x.id === it.productId)!;
      if (p.stock < it.qty) throw new BadRequestException(`Stock insuficiente para: ${p.name}`);
    }

    const totalCrc = input.items.reduce((acc, it) => {
      const p = products.find((x) => x.id === it.productId)!;
      return acc + p.priceCrc * it.qty;
    }, 0);

    const number = `TR-${Date.now().toString().slice(-6)}`;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          number,
          userId, // ✅ ahora viene del JWT
          storeId: input.storeId,
          totalCrc,
          items: {
            create: input.items.map((it) => {
              const p = products.find((x) => x.id === it.productId)!;
              return { productId: p.id, qty: it.qty, priceCrc: p.priceCrc };
            }),
          },
        },
        include: { items: true },
      });

      for (const it of input.items) {
        await tx.product.update({
          where: { id: it.productId },
          data: { stock: { decrement: it.qty } },
        });
      }

      return order;
    });
  }

  async listOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { store: true, items: true },
    });
  }

  async getOrder(userId: string, id: string) {
    return this.prisma.order.findFirst({
      where: { id, userId },
      include: { store: true, items: { include: { product: true } } },
    });
  }
}


import { BadRequestException, ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) { }

  async createOrder(
    userId: string,
    input: {
      storeId: string;
      items: { productId: string; qty: number }[];
    },
  ) {
    if (!userId) throw new BadRequestException("userId requerido");
    if (!input.storeId) throw new BadRequestException("storeId requerido");
    if (!input.items?.length) throw new BadRequestException("Carrito vacío");

    // Productos de esa tienda (activos)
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
      if (p.stock < it.qty) {
        throw new BadRequestException(`Stock insuficiente para: ${p.name}`);
      }
    }

    const totalCrc = input.items.reduce((acc, it) => {
      const p = products.find((x) => x.id === it.productId)!;
      return acc + p.priceCrc * it.qty;
    }, 0);

    const number = `TR-${Date.now().toString().slice(-6)}`;

    return this.prisma.$transaction(async (tx) => {
      // ✅ 1) Verificar que el usuario exista (FK)
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      if (!user) throw new BadRequestException("Usuario inválido");

      // ✅ 1.1) Verificar tienda válida/activa
      const store = await tx.store.findUnique({
        where: { id: input.storeId },
        select: { id: true, active: true },
      });
      if (!store || !store.active) throw new BadRequestException("Tienda inválida o inactiva");

      // ✅ 2) Crear orden asociada al usuario logueado
      const order = await tx.order.create({
        data: {
          number,
          userId, // ✅ usa el userId real del JWT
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

      // ✅ 3) Descontar stock (seguro: evita que quede negativo por carreras)
      for (const it of input.items) {
        const updated = await tx.product.updateMany({
          where: { id: it.productId, stock: { gte: it.qty } },
          data: { stock: { decrement: it.qty } },
        });

        if (updated.count !== 1) {
          // rollback automático por estar dentro de transaction
          const p = products.find((x) => x.id === it.productId);
          throw new BadRequestException(`Stock insuficiente para: ${p?.name ?? it.productId}`);
        }
      }

      return order;
    });
  }


  // ✅ Historial de órdenes SOLO del usuario logueado
  async listOrders(userId: string, role: string) {
    if (!userId) throw new BadRequestException("userId requerido");

    if (role === "CUSTOMER") {
      return this.prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: { store: true, items: true },
      });
    }

    if (role === "WORKSHOP") {
      // 🔑 buscar a qué tienda pertenece este usuario-taller
      const u = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, workshopStoreId: true },
      });

      if (!u || u.role !== "WORKSHOP") return [];
      if (!u?.workshopStoreId) return [];

      return this.prisma.order.findMany({
        where: { storeId: u.workshopStoreId },
        orderBy: { createdAt: "desc" },
        include: { user: true, items: true },
      });
    }

    if (role === "SUPER_ADMIN") {
      return this.prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: { user: true, store: true, items: true },
      });
    }

    return [];
  }


  // ✅ Detalle SOLO si la orden pertenece al usuario logueado
  async getOrder(userId: string, id: string) {
    if (!userId) throw new BadRequestException("userId requerido");

    // Traigo el usuario para saber role y workshopStoreId
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, workshopStoreId: true },
    });
    if (!u) return null;

    // CUSTOMER: solo puede ver su orden
    if (u.role === "CUSTOMER") {
      return this.prisma.order.findFirst({
        where: { id, userId },
        include: {
          store: { select: { id: true, name: true, address: true, phone: true } },
          items: { include: { product: { select: { id: true, name: true, priceCrc: true } } } },
        },
      });
    }

    // WORKSHOP: solo puede ver órdenes de SU tienda
    if (u.role === "WORKSHOP") {
      if (!u.workshopStoreId) return null;

      return this.prisma.order.findFirst({
        where: { id, storeId: u.workshopStoreId },
        include: {
          user: { select: { id: true, email: true, name: true } }, // útil para ver cliente
          store: { select: { id: true, name: true, address: true, phone: true } },
          items: { include: { product: { select: { id: true, name: true, priceCrc: true } } } },
        },
      });
    }

    // SUPER_ADMIN: puede ver todo
    if (u.role === "SUPER_ADMIN") {
      return this.prisma.order.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, email: true, name: true } },
          store: { select: { id: true, name: true, address: true, phone: true } },
          items: { include: { product: { select: { id: true, name: true, priceCrc: true } } } },
        },
      });
    }

    return null;
  }

  async updateOrderStatus(userId: string, role: string, orderId: string, status: string) {
    const next = status.toUpperCase();

    const allowed = ["PENDING", "PAID", "READY", "PICKED_UP", "CANCELLED"];
    if (!allowed.includes(next)) throw new BadRequestException("Status inválido");

    if (role === "CUSTOMER") throw new ForbiddenException("No autorizado");

    if (role === "SUPER_ADMIN") {
      return this.prisma.order.update({
        where: { id: orderId },
        data: { status: next as any },
      });
    }

    // WORKSHOP: solo su tienda
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { workshopStoreId: true },
    });
    if (!u?.workshopStoreId) throw new ForbiddenException("Usuario taller sin tienda");

    const order = await this.prisma.order.findUnique({ where: { id: orderId }, select: { storeId: true } });
    if (!order) throw new BadRequestException("Orden no existe");
    if (order.storeId !== u.workshopStoreId) throw new ForbiddenException("No pertenece a tu tienda");

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: next as any },
    });
  }
  async updateStatus(userId: string, role: string, orderId: string, status: string) {
    if (role !== "WORKSHOP" && role !== "SUPER_ADMIN") {
      throw new BadRequestException("No autorizado");
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { store: true },
    });

    if (!order) throw new BadRequestException("Orden no encontrada");

    if (role === "WORKSHOP") {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { workshopStoreId: true },
      });

      if (!user?.workshopStoreId || user.workshopStoreId !== order.storeId) {
        throw new BadRequestException("No autorizado para esta orden");
      }
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: status as any },
    });
  }
}

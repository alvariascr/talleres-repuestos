import {
  BadRequestException,
  Injectable,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

type CreateProductDto = {
  name: string;
  priceCrc: number;
  stock?: number;
  imageUrl?: string;
  sku?: string;
};

type UpdateProductDto = Partial<{
  name: string;
  priceCrc: number;
  stock: number;
  imageUrl: string;
  sku: string;
  active: boolean;
}>;

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  // ✅ helper: validar workshop + tienda asignada (y que exista)
  private async getWorkshopStoreIdOrThrow(userId: string) {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, workshopStoreId: true },
    });

    if (!u) throw new BadRequestException("Usuario inválido");
    if (u.role !== "WORKSHOP") throw new ForbiddenException("No autorizado");
    if (!u.workshopStoreId)
      throw new BadRequestException("WORKSHOP sin tienda asignada");

    const store = await this.prisma.store.findUnique({
      where: { id: u.workshopStoreId },
      select: { id: true, active: true },
    });

    if (!store) throw new NotFoundException("Tienda asignada no existe");
    if (!store.active) throw new ForbiddenException("La tienda está inactiva");

    return store.id;
  }

  async listWorkshopProducts(userId: string, includeInactive = false) {
    const storeId = await this.getWorkshopStoreIdOrThrow(userId);

    return this.prisma.product.findMany({
      where: {
        storeId,
        ...(includeInactive ? {} : { active: true }),
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async createWorkshopProduct(userId: string, data: CreateProductDto) {
    const storeId = await this.getWorkshopStoreIdOrThrow(userId);

    const name = data.name?.trim();
    if (!name) throw new BadRequestException("name requerido");

    if (!Number.isFinite(data.priceCrc) || data.priceCrc <= 0) {
      throw new BadRequestException("priceCrc inválido");
    }

    const stock =
      typeof data.stock === "number" && Number.isFinite(data.stock)
        ? Math.max(0, Math.trunc(data.stock))
        : 0;

    const sku = data.sku?.trim();
    const imageUrl = data.imageUrl?.trim();

    return this.prisma.product.create({
      data: {
        storeId,
        name,
        priceCrc: Math.trunc(data.priceCrc),
        stock,
        sku: sku ? sku : null,
        imageUrl: imageUrl ? imageUrl : null,
        active: true,
      },
    });
  }

  async updateWorkshopProduct(userId: string, productId: string, data: UpdateProductDto) {
    const storeId = await this.getWorkshopStoreIdOrThrow(userId);

    const p = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, storeId: true },
    });

    if (!p) throw new NotFoundException("Producto no encontrado");
    if (p.storeId !== storeId) throw new ForbiddenException("No autorizado");

    const updateData: any = {};

    if (typeof data.name === "string") {
      const v = data.name.trim();
      if (!v) throw new BadRequestException("name inválido");
      updateData.name = v;
    }

    if (typeof data.sku === "string") {
      const v = data.sku.trim();
      updateData.sku = v ? v : null;
    }

    if (typeof data.imageUrl === "string") {
      const v = data.imageUrl.trim();
      updateData.imageUrl = v ? v : null;
    }

    if (typeof data.priceCrc === "number") {
      if (!Number.isFinite(data.priceCrc) || data.priceCrc <= 0) {
        throw new BadRequestException("priceCrc inválido");
      }
      updateData.priceCrc = Math.trunc(data.priceCrc);
    }

    if (typeof data.stock === "number") {
      if (!Number.isFinite(data.stock) || data.stock < 0) {
        throw new BadRequestException("stock inválido");
      }
      updateData.stock = Math.trunc(data.stock);
    }

    if (typeof data.active === "boolean") updateData.active = data.active;

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException("No hay campos para actualizar");
    }

    return this.prisma.product.update({
      where: { id: productId },
      data: updateData,
    });
  }

  async deleteWorkshopProduct(userId: string, productId: string) {
    return this.updateWorkshopProduct(userId, productId, { active: false });
  }

  // ✅ SET IMAGE (WORKSHOP solo su tienda / SUPER_ADMIN todo)
   async setProductImage(authUser: any, productId: string, imageUrl: string) {
    const role = authUser?.role;
    const userId = authUser?.sub;

    if (!["WORKSHOP", "SUPER_ADMIN"].includes(role)) {
      throw new BadRequestException("No autorizado");
    }

    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, storeId: true },
    });
    if (!product) throw new BadRequestException("Producto no existe");

    // Si es WORKSHOP: el producto debe ser de su tienda
    if (role === "WORKSHOP") {
      const u = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { workshopStoreId: true },
      });

      if (!u?.workshopStoreId) {
        throw new BadRequestException("Taller sin tienda asignada");
      }
      if (product.storeId !== u.workshopStoreId) {
        throw new BadRequestException("Producto no pertenece a tu tienda");
      }
    }

    return this.prisma.product.update({
      where: { id: productId },
      data: { imageUrl },
    });
  }
}
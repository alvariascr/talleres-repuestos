import { Body, Controller, Get, Param, Post, Req, UseGuards, BadRequestException, Patch, ForbiddenException } from "@nestjs/common";
import { OrdersService } from "./orders.service";
import { AuthGuard } from "@nestjs/passport";


@Controller("orders")
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) { }

  // ✅ Crear orden SOLO si está logueado
  @UseGuards(AuthGuard("jwt"))
  @Post()
  create(
    @Req() req: any,
    @Body() body: { storeId: string; items: { productId: string; qty: number }[] },
  ) {
    // 🔒 SOLO clientes (y si querés admin)
    const role = req.user.role;
    if (role !== "CUSTOMER" && role !== "SUPER_ADMIN") {
      throw new ForbiddenException("Tu usuario de taller no puede comprar");
    }
    const userId = req.user.sub; // 👈 viene del JWT
    return this.ordersService.createOrder(userId, body);
  }

  // ✅ Historial de órdenes del cliente logueado
  @UseGuards(AuthGuard("jwt"))
  @Get()
  list(@Req() req: any) {
    return this.ordersService.listOrders(req.user.sub, req.user.role);
  }

  // ✅ Detalle de orden (solo del usuario logueado)
  @UseGuards(AuthGuard("jwt"))
  @Get(":id")
  detail(@Req() req: any, @Param("id") id: string) {
    return this.ordersService.getOrder(req.user.sub, id);
  }

  // ✅ Cambiar estado (WORKSHOP o SUPER_ADMIN)
  @UseGuards(AuthGuard("jwt"))
  @Patch(":id/status")
  updateStatus(
    @Req() req: any,
    @Param("id") id: string,
    @Body() body: { status: string },
  ): any {
    if (!body?.status) throw new BadRequestException("status requerido");
    return this.ordersService.updateOrderStatus(req.user.sub, req.user.role, id, body.status);
  }

}


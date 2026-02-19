import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "./prisma/prisma.module";
import { StoresModule } from "./stores/stores.module";
import { OrdersModule } from './orders/orders.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [
    PrismaModule,
    StoresModule,
    OrdersModule,
    AuthModule,
    ProductsModule,   // 👈 ESTA LÍNEA ES CLAVE
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

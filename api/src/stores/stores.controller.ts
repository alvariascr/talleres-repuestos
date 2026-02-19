import { Controller, Get, Param } from "@nestjs/common";
import { StoresService } from "./stores.service";

@Controller("stores")
export class StoresController {
  constructor(private readonly storesService: StoresService) {}

  @Get()
  async listStores() {
    return this.storesService.listStores();
  }

  @Get(":id/products")
  async listProducts(@Param("id") id: string) {
    return this.storesService.listStoreProducts(id);
  }
}

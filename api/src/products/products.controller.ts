import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { ProductsService } from "./products.service";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";

@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // ✅ Listar productos del taller logueado
  @UseGuards(AuthGuard("jwt"))
  @Get("workshop")
  listWorkshop(@Req() req: any) {
    return this.productsService.listWorkshopProducts(req.user.sub);
  }

  // ✅ Crear producto del taller logueado
  @UseGuards(AuthGuard("jwt"))
  @Post("workshop")
  createWorkshop(
    @Req() req: any,
    @Body()
    body: {
      name: string;
      priceCrc: number;
      stock?: number;
      imageUrl?: string; // (opcional) si querés guardar un link manual
      sku?: string;
    },
  ) {
    return this.productsService.createWorkshopProduct(req.user.sub, body);
  }

  // ✅ Editar producto (taller)
  @UseGuards(AuthGuard("jwt"))
  @Patch("workshop/:id")
  updateWorkshop(
    @Req() req: any,
    @Param("id") id: string,
    @Body()
    body: Partial<{
      name: string;
      priceCrc: number;
      stock: number;
      imageUrl: string;
      sku: string;
      active: boolean;
    }>,
  ) {
    return this.productsService.updateWorkshopProduct(req.user.sub, id, body);
  }

  // ✅ “Eliminar” (desactivar)
  @UseGuards(AuthGuard("jwt"))
  @Delete("workshop/:id")
  removeWorkshop(@Req() req: any, @Param("id") id: string) {
    return this.productsService.deleteWorkshopProduct(req.user.sub, id);
  }

  // ✅ Subir imagen a un producto (WORKSHOP / SUPER_ADMIN)
  // POST /products/workshop/:id/image  (multipart/form-data con campo "file")
  @UseGuards(AuthGuard("jwt"))
  @Post("workshop/:id/image")
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: "./uploads/products",
        filename: (req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith("image/")) {
          return cb(new Error("Solo imágenes"), false);
        }
        cb(null, true);
      },
      limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
    }),
  )
  uploadProductImage(
    @Req() req: any,
    @Param("id") productId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) return { message: "Archivo requerido" };

    const imageUrl = `http://localhost:3000/uploads/products/${file.filename}`;

    // ✅ en el service validás permisos (WORKSHOP solo su tienda / ADMIN todo)
    return this.productsService.setProductImage(
      req.user.sub,
      productId,
      imageUrl,
    );
  }
}
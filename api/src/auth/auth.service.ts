import { BadRequestException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";
import * as bcrypt from "bcrypt";

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(data: { email: string; name: string; password: string }) {
    const email = data.email.toLowerCase().trim();

    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new BadRequestException("Ese correo ya está registrado");

    const passwordHash = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email,
        name: data.name,
        password: passwordHash,
        role: "CUSTOMER", // o el rol que tengas
      },
      select: { id: true, email: true, role: true, name: true },
    });

    return this.sign(user);
  }

  async login(data: { email: string; password: string }) {
    const email = data.email.toLowerCase().trim();

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException("Credenciales inválidas");

    const ok = await bcrypt.compare(data.password, user.password);
    if (!ok) throw new UnauthorizedException("Credenciales inválidas");

    return this.sign({ id: user.id, email: user.email, role: user.role, name: user.name });
  }

  private sign(user: { id: string; email: string; role: string; name?: string }) {
    const token = this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
    return { token, user };
  }
}

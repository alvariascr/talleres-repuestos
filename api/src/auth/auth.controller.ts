import { Body, UseGuards ,Controller, Get, Post, Req } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { AuthGuard } from '@nestjs/passport';


@Controller()
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post("auth/register")
  register(@Body() body: { email: string; name: string; password: string }) {
    return this.auth.register(body);
  }

  @Post("auth/login")
  login(@Body() body: { email: string; password: string }) {
    return this.auth.login(body);
  }

  @UseGuards(AuthGuard('jwt'))
  @Get("me")
  me(@Req() req: any) {
    return req.user; // { sub, email, role }
  }
}

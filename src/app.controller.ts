import { Controller, Get, UseGuards } from '@nestjs/common';
import { Public } from './auth/decorators/public.decorator';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './auth/guards/permissions.guard';
import { AppService } from './app.service';

@Controller()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Public() // mensaje de bienvenida de la API
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}

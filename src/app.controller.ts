import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './auth/decorators/public.decorator';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { PermissionsGuard } from './auth/guards/permissions.guard';
import { AppService } from './app.service';

@ApiTags('App')
@Controller()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Public() // mensaje de bienvenida de la API
export class AppController {
  constructor(private readonly appService: AppService) {}

  @ApiOperation({ summary: 'API welcome message' })
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}

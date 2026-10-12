import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';

// Cada usuario ve y maneja SOLO sus notificaciones (sale del token)
@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // Las notificaciones las crea el sistema; a mano, solo el admin
  @ApiOperation({ summary: 'Create a notification manually (admin)' })
  @Post()
  @Permissions('access_admin_panel')
  create(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.create(dto);
  }

  // Mis notificaciones. ?is_read=false para solo las no leídas
  @ApiQuery({ name: 'is_read', required: false, description: 'false to get only unread ones', enum: ['true', 'false'] })
  @ApiOperation({ summary: 'My notifications' })
  @Get()
  @Permissions('read_notifications')
  findAll(@Req() req: AuthenticatedRequest, @Query('is_read') isRead?: string) {
    return this.notificationsService.findAll(req.user!.id, isRead);
  }

  @ApiOperation({ summary: 'Get one of my notifications' })
  @Get(':id')
  @Permissions('read_notifications')
  findOne(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.notificationsService.findOne(id, req.user!);
  }

  // Marcarla como leída
  @ApiOperation({ summary: 'Mark a notification as read' })
  @Patch(':id')
  @Permissions('update_notifications')
  update(
    @Param('id', ParseBigintPipe) id: string,
    @Body() dto: UpdateNotificationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.notificationsService.update(id, dto, req.user!);
  }

  @ApiOperation({ summary: 'Delete one of my notifications' })
  @Delete(':id')
  @Permissions('update_notifications')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.notificationsService.remove(id, req.user!);
  }
}

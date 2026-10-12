import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { UserStatus } from '../../entities/user.entity';
import { Permissions } from '../decorators/permissions.decorator';
import { Public } from '../decorators/public.decorator';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PermissionsGuard } from '../guards/permissions.guard';
import type { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

import { AssignRoleDto } from './dto/assign-role.dto';
import { ChangeEmailDto } from './dto/change-email.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CloseAccountDto } from './dto/close-account.dto';
import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';
import { UpdateNotificationSettingsDto } from './dto/update-notification-settings.dto';
import { UpdatePrivacyDto } from './dto/update-privacy.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserService } from './user.service';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  // ⚠️ rutas fijas (me, admin/summary) ANTES de @Get(':id')

  // mi perfil
  @ApiOperation({ summary: 'Get my profile' })
  @Get('me')
  @Permissions('read_own_profile')
  getMe(@Req() req: AuthenticatedRequest) {
    return this.userService.getMe(req.user!);
  }

  // guarda la respuesta del onboarding inicial.
  @ApiOperation({ summary: 'Save the onboarding answer' })
  @Patch('me/onboarding')
  @Permissions('update_profile')
  completeOnboarding(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CompleteOnboardingDto,
  ) {
    return this.userService.completeOnboarding(req.user!, dto);
  }

  // editar mi perfil
  @ApiOperation({ summary: 'Edit my profile' })
  @Patch('me')
  @Permissions('update_profile')
  updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(req.user!, dto);
  }

  // cambiar contraseña
  @ApiOperation({ summary: 'Change my password' })
  @Patch('me/password')
  @Permissions('update_account')
  changePassword(
    @Req() req: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.userService.changePassword(req.user!, dto);
  }

  // cambiar correo
  @ApiOperation({ summary: 'Change my email' })
  @Patch('me/email')
  @Permissions('update_account')
  changeEmail(@Req() req: AuthenticatedRequest, @Body() dto: ChangeEmailDto) {
    return this.userService.changeEmail(req.user!, dto);
  }

  // privacidad
  @ApiOperation({ summary: 'Update my privacy settings' })
  @Patch('me/privacy')
  @Permissions('update_account')
  updatePrivacy(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdatePrivacyDto,
  ) {
    return this.userService.updatePrivacy(req.user!, dto);
  }

  // preferencias de notificaciones
  @ApiOperation({ summary: 'Update my notification preferences' })
  @Patch('me/notification-settings')
  @Permissions('update_account')
  updateNotificationSettings(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateNotificationSettingsDto,
  ) {
    return this.userService.updateNotificationSettings(req.user!, dto);
  }

  // cerrar mi cuenta (pide contraseña + confirm: true)
  @ApiOperation({ summary: 'Close my account (password + confirm required)' })
  @Post('me/close')
  @HttpCode(HttpStatus.OK)
  @Permissions('update_account')
  closeAccount(@Req() req: AuthenticatedRequest, @Body() dto: CloseAccountDto) {
    return this.userService.closeAccount(req.user!, dto);
  }

  // resumen del panel de administración
  @ApiOperation({ summary: 'Admin panel summary' })
  @Get('admin/summary')
  @Permissions('access_admin_panel')
  adminSummary() {
    return this.userService.adminSummary();
  }

  // listado completo de usuarios. ej: /users?search=juan&status=suspended
  @ApiQuery({ name: 'search', required: false, description: 'Text to search by name, username or email' })
  @ApiQuery({ name: 'status', required: false, description: 'Filter by account status', enum: UserStatus })
  @ApiOperation({ summary: 'List users (admin)' })
  @Get()
  @Permissions('read_users')
  findAll(
    @Query('search') search?: string,
    @Query('status', new ParseEnumPipe(UserStatus, { optional: true }))
    status?: UserStatus,
  ) {
    return this.userService.findAll(search, status);
  }

  // perfil de otro usuario (público, respeta su privacidad)
  @ApiOperation({ summary: 'Public profile of a user (respects their privacy)' })
  @Get(':id')
  @Public()
  getPublicProfile(@Param('id', ParseIntPipe) id: number) {
    return this.userService.getPublicProfile(String(id));
  }

  // suspender / reactivar
  @ApiOperation({ summary: 'Suspend a user (admin)' })
  @Patch(':id/suspend')
  @Permissions('suspend_user')
  suspend(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.userService.setStatus(String(id), UserStatus.Suspended, req.user!);
  }

  @ApiOperation({ summary: 'Reactivate a suspended user (admin)' })
  @Patch(':id/reactivate')
  @Permissions('suspend_user')
  reactivate(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.userService.setStatus(String(id), UserStatus.Active, req.user!);
  }

  // asignar rol
  @ApiOperation({ summary: 'Assign a role to a user (admin)' })
  @Patch(':id/role')
  @Permissions('assign_role')
  assignRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignRoleDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.userService.assignRole(String(id), dto, req.user!);
  }

  // eliminar permanentemente
  @ApiOperation({ summary: 'Delete a user permanently (admin)' })
  @Delete(':id')
  @Permissions('delete_user')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.userService.remove(String(id), req.user!);
  }
}

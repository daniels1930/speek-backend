import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req, UseGuards } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { GroupMembersService } from './group-members.service';
import { CreateGroupMemberDto } from './dto/create-group-member.dto';
import { UpdateGroupMemberDto } from './dto/update-group-member.dto';

@Controller('group-members')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class GroupMembersController {
  constructor(private readonly groupMembersService: GroupMembersService) {}

  // unirme a un grupo (el usuario sale del token)
  @Post()
  @Permissions('join_group')
  create(@Body() dto: CreateGroupMemberDto, @Req() req: AuthenticatedRequest) {
    return this.groupMembersService.create({ ...dto, user_id: req.user!.id });
  }

  // ?group_id=X miembros del grupo · ?user_id=X grupos de un usuario
  @Get()
  @Public()
  findAll(@Query('group_id') groupId?: string, @Query('user_id') userId?: string) {
    return this.groupMembersService.findAll(groupId, userId);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.groupMembersService.findOne(id);
  }

  @Patch(':id')
  @Permissions('join_group')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateGroupMemberDto) {
    return this.groupMembersService.update(id, dto);
  }

  // salir del grupo
  @Delete(':id')
  @Permissions('join_group')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.groupMembersService.remove(id, req.user!);
  }
}

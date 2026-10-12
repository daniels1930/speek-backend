import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { GroupMembersService } from './group-members.service';
import { CreateGroupMemberDto } from './dto/create-group-member.dto';
import { UpdateGroupMemberDto } from './dto/update-group-member.dto';

@ApiTags('Group members')
@Controller('group-members')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class GroupMembersController {
  constructor(private readonly groupMembersService: GroupMembersService) {}

  // unirme a un grupo (el usuario sale del token)
  @ApiOperation({ summary: 'Join a group (user from the token)' })
  @Post()
  @Permissions('join_group')
  create(@Body() dto: CreateGroupMemberDto, @Req() req: AuthenticatedRequest) {
    return this.groupMembersService.create({ ...dto, user_id: req.user!.id });
  }

  // ?group_id=X miembros del grupo · ?user_id=X grupos de un usuario
  @ApiQuery({ name: 'group_id', required: false, description: 'Members of this group' })
  @ApiQuery({ name: 'user_id', required: false, description: 'Groups of this user' })
  @ApiOperation({ summary: 'List group members' })
  @Get()
  @Public()
  findAll(@Query('group_id') groupId?: string, @Query('user_id') userId?: string) {
    return this.groupMembersService.findAll(groupId, userId);
  }

  @ApiOperation({ summary: 'Get a group membership' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.groupMembersService.findOne(id);
  }

  @ApiOperation({ summary: 'Update a group membership' })
  @Patch(':id')
  @Permissions('join_group')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateGroupMemberDto) {
    return this.groupMembersService.update(id, dto);
  }

  // salir del grupo
  @ApiOperation({ summary: 'Leave a group' })
  @Delete(':id')
  @Permissions('join_group')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.groupMembersService.remove(id, req.user!);
  }
}

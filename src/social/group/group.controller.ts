import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req, UseGuards } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { GroupService } from './group.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';

// Explorar y buscar grupos es público; crear y administrar pide cuenta
@Controller('group')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class GroupController {
  constructor(private readonly groupService: GroupService) {}

  // el creador sale del token (y queda como miembro)
  @Post()
  @Permissions('create_group')
  create(@Body() createGroupDto: CreateGroupDto, @Req() req: AuthenticatedRequest) {
    return this.groupService.create({ ...createGroupDto, creator_id: req.user!.id });
  }

  @Get()
  @Public()
  findAll(@Query('search') search?: string) {
    return this.groupService.findAll(search);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.groupService.findOne(id);
  }

  @Patch(':id')
  @Permissions('update_group')
  update(
    @Param('id', ParseBigintPipe) id: string,
    @Body() updateGroupDto: UpdateGroupDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.groupService.update(id, updateGroupDto, req.user!);
  }

  @Delete(':id')
  @Permissions('delete_group')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.groupService.remove(id, req.user!);
  }
}

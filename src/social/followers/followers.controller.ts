import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../../community/common/parse-bigint.pipe';
import { FollowersService } from './followers.service';
import { CreateFollowerDto } from './dto/create-follower.dto';
import { UpdateFollowerDto } from './dto/update-follower.dto';

@ApiTags('Followers')
@Controller('followers')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class FollowersController {
  constructor(private readonly followersService: FollowersService) {}

  // seguir a alguien (quien sigue sale del token)
  @ApiOperation({ summary: 'Follow a user (follower from the token)' })
  @Post()
  @Permissions('follow_user')
  create(@Body() dto: CreateFollowerDto, @Req() req: AuthenticatedRequest) {
    return this.followersService.create({ ...dto, follower_user_id: req.user!.id });
  }

  // ?followed_user_id=X -> seguidores de X · ?follower_user_id=X -> a quién sigue X
  @ApiQuery({ name: 'follower_user_id', required: false, description: 'Who this user follows' })
  @ApiQuery({ name: 'followed_user_id', required: false, description: 'Followers of this user' })
  @ApiOperation({ summary: 'List follows' })
  @Get()
  @Public()
  findAll(
    @Query('follower_user_id') followerUserId?: string,
    @Query('followed_user_id') followedUserId?: string,
  ) {
    return this.followersService.findAll(followerUserId, followedUserId);
  }

  @ApiOperation({ summary: 'Get a follow' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.followersService.findOne(id);
  }

  @ApiOperation({ summary: 'Update a follow' })
  @Patch(':id')
  @Permissions('follow_user')
  update(@Param('id', ParseBigintPipe) id: string, @Body() dto: UpdateFollowerDto) {
    return this.followersService.update(id, dto);
  }

  // Dejar de seguir
  @ApiOperation({ summary: 'Unfollow' })
  @Delete(':id')
  @Permissions('follow_user')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.followersService.remove(id, req.user!);
  }
}

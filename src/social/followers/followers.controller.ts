import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { FollowersService } from './followers.service';
import { CreateFollowerDto } from './dto/create-follower.dto';
import { UpdateFollowerDto } from './dto/update-follower.dto';

@Controller('followers')
export class FollowersController {
  constructor(private readonly followersService: FollowersService) {}

  @Post()
  create(@Body() dto: CreateFollowerDto) {
    return this.followersService.create(dto);
  }

  @Get()
  findAll(@Query('follower_user_id') followerUserId?: string, @Query('followed_user_id') followedUserId?: string) {
    return this.followersService.findAll(followerUserId, followedUserId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.followersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateFollowerDto) {
    return this.followersService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.followersService.remove(id);
  }
}
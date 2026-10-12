import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CreateLikeDto } from './dto/create-like.dto';
import { LikesService } from './likes.service';

// Ver los likes es público; dar o quitar like pide cuenta
@Controller('likes')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post()
  @Permissions('like_post')
  create(@Body() dto: CreateLikeDto, @Req() req: AuthenticatedRequest) {
    return this.likesService.create({ ...dto, user_id: req.user!.id });
  }

  // Poner o quitar like con un solo botón
  @Post('toggle')
  @Permissions('like_post')
  toggle(@Body() dto: CreateLikeDto, @Req() req: AuthenticatedRequest) {
    return this.likesService.toggle({ ...dto, user_id: req.user!.id });
  }

  @Get('post/:postId')
  @Public()
  findAllByPost(@Param('postId', ParseBigintPipe) postId: string) {
    return this.likesService.findAllByPost(postId);
  }

  // Quitar MI like de un post (el usuario sale del token)
  @Delete(':postId')
  @Permissions('like_post')
  remove(@Param('postId', ParseBigintPipe) postId: string, @Req() req: AuthenticatedRequest) {
    return this.likesService.remove(postId, req.user!.id);
  }
}

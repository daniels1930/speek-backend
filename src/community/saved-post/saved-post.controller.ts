import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { CreateSavedPostDto } from './dto/create-saved-post.dto';
import { SavedPostService } from './saved-post.service';

// los guardados son privados de cada usuario
@Controller('saved-post')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Permissions('save_post')
export class SavedPostController {
  constructor(private readonly savedPostService: SavedPostService) {}

  @Post()
  create(@Body() dto: CreateSavedPostDto, @Req() req: AuthenticatedRequest) {
    return this.savedPostService.create({ ...dto, user_id: req.user!.id });
  }

  // Mis guardados (el usuario sale del token)
  @Get('me')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.savedPostService.findAllByUser(req.user!.id);
  }

  // Quitar un post de MIS guardados
  @Delete(':postId')
  remove(@Param('postId', ParseBigintPipe) postId: string, @Req() req: AuthenticatedRequest) {
    return this.savedPostService.remove(req.user!.id, postId);
  }
}

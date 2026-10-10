import { Body, Controller, Delete, Get, Param, Patch, Post as HttpPost, Req, UseGuards } from '@nestjs/common';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { PostService } from './post.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

// Leer es público (un visitante ve una muestra); publicar e interactuar pide cuenta
@Controller('post')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PostController {
  constructor(private readonly postService: PostService) {}

  // el autor sale del token
  @HttpPost()
  @Permissions('create_post')
  create(@Body() createPostDto: CreatePostDto, @Req() req: AuthenticatedRequest) {
    return this.postService.create({ ...createPostDto, user_id: req.user!.id });
  }

  @Get()
  @Public()
  findAll() {
    return this.postService.findAll();
  }

  // OJO: las rutas fijas van antes de @Get(':id')
  // posts de un vehículo
  @Get('car/:carId')
  @Public()
  findAllByCar(@Param('carId', ParseBigintPipe) carId: string) {
    return this.postService.findAllByCar(carId);
  }

  // posts de un grupo
  @Get('group/:groupId')
  @Public()
  findAllByGroup(@Param('groupId', ParseBigintPipe) groupId: string) {
    return this.postService.findAllByGroup(groupId);
  }

  // enlace público para compartir una publicación.
  @Get(':id/share')
  @Public()
  share(@Param('id', ParseBigintPipe) id: string) {
    return this.postService.getShareLink(id);
  }

  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.postService.findOne(id);
  }

  @Patch(':id')
  @Permissions('update_post')
  update(
    @Param('id', ParseBigintPipe) id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.postService.update(id, updatePostDto, req.user!);
  }

  @Delete(':id')
  @Permissions('delete_post')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.postService.remove(id, req.user!);
  }
}

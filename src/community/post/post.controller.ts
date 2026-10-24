import { Body, Controller, Delete, Get, Param, Patch, Post as HttpPost, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../auth/decorators/permissions.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { ParseBigintPipe } from '../common/parse-bigint.pipe';
import { PostService } from './post.service';
import { CreatePostDto } from './dto/create-post.dto';
import { FeedQueryDto } from './dto/feed-query.dto';
import { UpdatePostDto } from './dto/update-post.dto';

// Leer es público (un visitante ve una muestra); publicar e interactuar pide cuenta
@ApiTags('Posts')
@Controller('post')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class PostController {
  constructor(private readonly postService: PostService) {}

  // el autor sale del token
  @ApiOperation({ summary: 'Create a post (author from the token)' })
  @HttpPost()
  @Permissions('create_post')
  create(@Body() createPostDto: CreatePostDto, @Req() req: AuthenticatedRequest) {
    return this.postService.create({ ...createPostDto, user_id: req.user!.id });
  }

  @ApiOperation({ summary: 'List posts' })
  @Get()
  @Public()
  findAll() {
    return this.postService.findAll();
  }

  // OJO: las rutas fijas van antes de @Get(':id')
  // feed paginado de la comunidad (requiere token)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Paginated feed with likes and comments count (requires token)' })
  @Get('feed')
  findFeed(@Query() query: FeedQueryDto, @Req() req: AuthenticatedRequest) {
    return this.postService.findFeed(query.page ?? 1, query.limit ?? 10, req.user!.id);
  }

  // posts de un vehículo
  @ApiOperation({ summary: 'Posts of a vehicle' })
  @Get('car/:carId')
  @Public()
  findAllByCar(@Param('carId', ParseBigintPipe) carId: string) {
    return this.postService.findAllByCar(carId);
  }

  // posts de un grupo
  @ApiOperation({ summary: 'Posts of a group' })
  @Get('group/:groupId')
  @Public()
  findAllByGroup(@Param('groupId', ParseBigintPipe) groupId: string) {
    return this.postService.findAllByGroup(groupId);
  }

  // enlace público para compartir una publicación.
  @ApiOperation({ summary: 'Public share link of a post' })
  @Get(':id/share')
  @Public()
  share(@Param('id', ParseBigintPipe) id: string) {
    return this.postService.getShareLink(id);
  }

  @ApiOperation({ summary: 'Get a post' })
  @Get(':id')
  @Public()
  findOne(@Param('id', ParseBigintPipe) id: string) {
    return this.postService.findOne(id);
  }

  @ApiOperation({ summary: 'Edit my post' })
  @Patch(':id')
  @Permissions('update_post')
  update(
    @Param('id', ParseBigintPipe) id: string,
    @Body() updatePostDto: UpdatePostDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.postService.update(id, updatePostDto, req.user!);
  }

  @ApiOperation({ summary: 'Delete my post' })
  @Delete(':id')
  @Permissions('delete_post')
  remove(@Param('id', ParseBigintPipe) id: string, @Req() req: AuthenticatedRequest) {
    return this.postService.remove(id, req.user!);
  }
}

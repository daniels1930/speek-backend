import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { Car, Comments, Group, GroupMembers, Likes, Post, PostMedia, SavedPost, User } from '../../entities';
import { assertGroupMember } from '../common/assert-group-member';
import { assertUserExists } from '../common/assert-user-exists';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';

@Injectable()
export class PostService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Car)
    private readonly carRepository: Repository<Car>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMembers)
    private readonly groupMembersRepository: Repository<GroupMembers>,
    @InjectRepository(Likes)
    private readonly likesRepository: Repository<Likes>,
    @InjectRepository(Comments)
    private readonly commentsRepository: Repository<Comments>,
  ) {}

  // el vehículo debe existir y ser del autor del post.
  private async validarVehiculo(carId: string, userId: string) {
    const car = await this.carRepository.findOneBy({ id: carId });

    if (!car) {
      throw new NotFoundException(`Vehicle with id ${carId} not found`);
    }

    if (car.user_id !== userId) {
      throw new ForbiddenException('You can only associate posts with your own vehicles');
    }
  }

  // el grupo debe existir y el autor debe ser miembro.
  private async validarGrupo(groupId: string, userId: string) {
    const exists = await this.groupRepository.existsBy({ id: groupId });

    if (!exists) {
      throw new NotFoundException(`Group with id ${groupId} not found`);
    }

    await assertGroupMember(this.groupMembersRepository, groupId, userId);
  }

  // crear publicación (las fotos/videos se agregan con /post-media).
  async create(createPostDto: CreatePostDto) {
    await assertUserExists(this.userRepository, createPostDto.user_id);

    if (createPostDto.car_id) {
      await this.validarVehiculo(createPostDto.car_id, createPostDto.user_id);
    }

    if (createPostDto.group_id) {
      await this.validarGrupo(createPostDto.group_id, createPostDto.user_id);
    }

    const post = this.postRepository.create(createPostDto);
    const saved = await this.postRepository.save(post);
    return this.findOne(saved.id);
  }

  // publicaciones recientes, de más nueva a más antigua.
  findAll() {
    return this.postRepository.find({
      relations: { user: true, car: true, group: true, media: true },
      order: { created_at: 'DESC' },
    });
  }

  // feed paginado: publicaciones recientes con el conteo de likes y comentarios,
  // y si el usuario ya le dio like (para pintar el corazón en el frontend)
  async findFeed(page: number, limit: number, userId: string) {
    const [posts, total] = await this.postRepository.findAndCount({
      relations: { user: true, car: true, group: true, media: true },
      // el id desempata posts con la misma fecha, para que no se repitan entre páginas
      order: { created_at: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    // likes y comentarios solo de los posts de esta página (dos consultas en total)
    const postIds = posts.map((post) => post.id);
    const [likes, comments] = postIds.length
      ? await Promise.all([
          this.likesRepository.find({
            where: { post_id: In(postIds) },
            select: { post_id: true, user_id: true },
          }),
          this.commentsRepository.find({
            where: { post_id: In(postIds) },
            select: { post_id: true },
          }),
        ])
      : [[], []];

    const data = posts.map((post) => ({
      ...post,
      likes_count: likes.filter((like) => like.post_id === post.id).length,
      comments_count: comments.filter((comment) => comment.post_id === post.id).length,
      liked_by_me: likes.some((like) => like.post_id === post.id && like.user_id === userId),
    }));

    const totalPages = Math.ceil(total / limit);
    return {
      data,
      meta: { page, limit, total, total_pages: totalPages, has_next_page: page < totalPages },
    };
  }

  // publicaciones de un vehículo (pestaña Posts de su perfil).
  async findAllByCar(carId: string) {
    const carExists = await this.carRepository.existsBy({ id: carId });

    if (!carExists) {
      throw new NotFoundException(`Vehicle with id ${carId} not found`);
    }

    return this.postRepository.find({
      where: { car_id: carId },
      relations: { user: true, media: true },
      order: { created_at: 'DESC' },
    });
  }

  // publicaciones visibles dentro de un grupo.
  async findAllByGroup(groupId: string) {
    const groupExists = await this.groupRepository.existsBy({ id: groupId });

    if (!groupExists) {
      throw new NotFoundException(`Group with id ${groupId} not found`);
    }

    return this.postRepository.find({
      where: { group_id: groupId },
      relations: { user: true, car: true, media: true },
      order: { created_at: 'DESC' },
    });
  }

  // genera un enlace público para compartir una publicación.
  async getShareLink(id: string) {
    await this.findOne(id);
    const appUrl = (process.env.PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    return { share_url: `${appUrl}/posts/${id}` };
  }

  async findOne(id: string) {
    const post = await this.postRepository.findOne({
      where: { id },
      relations: { user: true, car: true, group: true, media: true },
    });

    if (!post) {
      throw new NotFoundException(`Post with id ${id} not found`);
    }

    return post;
  }

  async update(id: string, updatePostDto: UpdatePostDto, currentUser: User) {
    const post = await this.findOne(id);
    // solo el autor edita su publicación
    if (post.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    // Si cambia el vehículo o el grupo, se validan igual que al crear (con el autor del post).
    if (updatePostDto.car_id && updatePostDto.car_id !== post.car_id) {
      await this.validarVehiculo(updatePostDto.car_id, post.user_id);
    }

    if (updatePostDto.group_id && updatePostDto.group_id !== post.group_id) {
      await this.validarGrupo(updatePostDto.group_id, post.user_id);
    }

    // Se guardan solo las columnas: si se asigna sobre el post con relaciones cargadas,
    // TypeORM usa el objeto car/group viejo y no cambia el FK.
    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    if (Object.keys(updatePostDto).length > 0) {
      await this.postRepository.update(id, updatePostDto);
    }
    return this.findOne(id);
  }

  // Al borrar el post se borra todo lo que cuelga de él (si no, los FK dan 500).
  // Las respuestas van antes que los comentarios raíz porque apuntan a ellos.
  async remove(id: string, currentUser: User) {
    const post = await this.findOne(id);
    // el autor o un admin que modera
    if (
      post.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.postRepository.manager.transaction(async (manager) => {
      await manager.delete(Likes, { post_id: id });
      await manager.delete(SavedPost, { post_id: id });
      await manager.delete(PostMedia, { post_id: id });
      await manager.delete(Comments, { post_id: id, parent_comment_id: Not(IsNull()) });
      await manager.delete(Comments, { post_id: id });
      await manager.delete(Post, { id });
    });

    return { deleted: true };
  }
}

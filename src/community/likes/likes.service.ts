import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Likes, Post, User } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { assertPostExists } from '../common/assert-post-exists';
import { assertUserExists } from '../common/assert-user-exists';
import { notifyUser } from '../../social/notifications/notify-user';
import { CreateLikeDto } from './dto/create-like.dto';

@Injectable()
export class LikesService {
  constructor(
    @InjectRepository(Likes)
    private readonly likesRepository: Repository<Likes>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // dar like. Devuelve el contador actualizado.
  async create(dto: CreateLikeDto) {
    await assertPostExists(this.postRepository, dto.post_id);
    await assertUserExists(this.userRepository, dto.user_id);

    const existing = await this.likesRepository.findOne({
      where: { post_id: dto.post_id, user_id: dto.user_id },
    });

    if (existing) {
      throw new ConflictException('This user has already liked this post');
    }

    // Columnas FK con insert:false -> la relación se asigna con el objeto
    await this.likesRepository.save(
      this.likesRepository.create({
        post: { id: dto.post_id },
        user: { id: dto.user_id },
      }),
    );

    // aviso al autor del post (si tiene activadas las notificaciones de likes)
    const post = await this.postRepository.findOneBy({ id: dto.post_id });
    const actor = await this.userRepository.findOneBy({ id: dto.user_id });
    await notifyUser(this.likesRepository, {
      userId: post!.user_id,
      actorId: dto.user_id,
      preference: 'notify_likes',
      type: 'new_like',
      referenceType: 'post',
      referenceId: dto.post_id,
      message: `${actor!.username} liked your post`,
    });

    return { liked: true, count: await this.countByPost(dto.post_id) };
  }

  // Quitar el like
  async remove(postId: string, userId: string) {
    const like = await this.likesRepository.findOne({
      where: { post_id: postId, user_id: userId },
    });

    if (!like) {
      throw new NotFoundException('This user has not liked this post');
    }

    await this.likesRepository.remove(like);
    return { liked: false, count: await this.countByPost(postId) };
  }

  // Un solo botón en el frontend: si ya tenía like lo quita, si no lo pone.
  async toggle(dto: CreateLikeDto) {
    await assertPostExists(this.postRepository, dto.post_id);
    await assertUserExists(this.userRepository, dto.user_id);

    const existing = await this.likesRepository.findOne({
      where: { post_id: dto.post_id, user_id: dto.user_id },
    });

    return existing ? this.remove(dto.post_id, dto.user_id) : this.create(dto);
  }

  countByPost(postId: string) {
    return this.likesRepository.count({ where: { post_id: postId } });
  }

  async findAllByPost(postId: string) {
    await assertPostExists(this.postRepository, postId);

    const likes = await this.likesRepository
      .createQueryBuilder('l')
      .leftJoin('l.user', 'u')
      .addSelect(['u.id', 'u.username', 'u.picture'])
      .where('l.post_id = :postId', { postId })
      .orderBy('l.created_at', 'DESC')
      .getMany();

    return { count: likes.length, likes };
  }
}

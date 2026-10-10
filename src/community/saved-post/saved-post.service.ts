import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post, SavedPost, User } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { assertPostExists } from '../common/assert-post-exists';
import { assertUserExists } from '../common/assert-user-exists';
import { CreateSavedPostDto } from './dto/create-saved-post.dto';

@Injectable()
export class SavedPostService {
  constructor(
    @InjectRepository(SavedPost)
    private readonly savedPostRepository: Repository<SavedPost>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // guardar una publicación
  async create(dto: CreateSavedPostDto) {
    await assertPostExists(this.postRepository, dto.post_id);
    await assertUserExists(this.userRepository, dto.user_id);

    const existing = await this.savedPostRepository.findOne({
      where: { user_id: dto.user_id, post_id: dto.post_id },
    });

    if (existing) {
      throw new ConflictException('This post is already saved');
    }

    // Columnas FK con insert:false -> la relación se asigna con el objeto
    await this.savedPostRepository.save(
      this.savedPostRepository.create({
        user: { id: dto.user_id },
        post: { id: dto.post_id },
      }),
    );

    return { saved: true };
  }

  // ver mis guardados (más reciente primero)
  findAllByUser(userId: string) {
    return this.savedPostRepository
      .createQueryBuilder('sp')
      .innerJoinAndSelect('sp.post', 'p')
      .leftJoin('p.user', 'u')
      .addSelect(['u.id', 'u.username', 'u.picture'])
      .leftJoinAndSelect('p.media', 'm')
      .where('sp.user_id = :userId', { userId })
      .orderBy('sp.created_at', 'DESC')
      .getMany();
  }

  // quitar de guardados
  async remove(userId: string, postId: string) {
    const savedPost = await this.savedPostRepository.findOne({
      where: { user_id: userId, post_id: postId },
    });

    if (!savedPost) {
      throw new NotFoundException('This post is not in your saved posts');
    }

    await this.savedPostRepository.remove(savedPost);
    return { saved: false };
  }
}

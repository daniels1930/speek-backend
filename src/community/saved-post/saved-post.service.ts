import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post, SavedPost } from '../../entities'; // ajusta esta ruta a donde tengas tu carpeta de entities
import { assertPostExists } from '../common/assert-post-exists';
import { CreateSavedPostDto } from './dto/create-saved-post.dto';

@Injectable()
export class SavedPostService {
  constructor(
    @InjectRepository(SavedPost)
    private readonly savedPostRepository: Repository<SavedPost>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
  ) {}

  // SUP-66: guardar una publicación
  async create(dto: CreateSavedPostDto) {
    await assertPostExists(this.postRepository, dto.post_id);

    const existing = await this.savedPostRepository.findOne({
      where: { user_id: dto.user_id, post_id: dto.post_id },
    });

    if (existing) {
      throw new ConflictException('Este post ya está guardado');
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

  // SUP-66: ver mis guardados (más reciente primero)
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

  // SUP-66: quitar de guardados
  async remove(userId: string, postId: string) {
    const savedPost = await this.savedPostRepository.findOne({
      where: { user_id: userId, post_id: postId },
    });

    if (!savedPost) {
      throw new NotFoundException('Este post no está en tus guardados');
    }

    await this.savedPostRepository.remove(savedPost);
    return { saved: false };
  }
}

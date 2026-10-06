import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comments } from '../../entities'; 
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comments)
    private readonly commentsRepository: Repository<Comments>,
  ) {}

  create(createCommentDto: CreateCommentDto) {
    const comment = this.commentsRepository.create(createCommentDto);
    return this.commentsRepository.save(comment);
  }

  findAllByPost(postId: string) {
    // Solo comentarios raíz, cada uno trae sus respuestas.
    return this.commentsRepository.find({
      where: { post_id: postId, parent_comment_id: null },
      relations: { user: true, replies: { user: true } },
      order: { created_at: 'ASC' },
    });
  }

  async findOne(id: string) {
    const comment = await this.commentsRepository.findOne({
      where: { id },
      relations: { user: true, replies: { user: true } },
    });

    if (!comment) {
      throw new NotFoundException(`Comentario ${id} no encontrado`);
    }

    return comment;
  }

  async update(id: string, updateCommentDto: UpdateCommentDto) {
    const comment = await this.findOne(id);
    Object.assign(comment, updateCommentDto);
    return this.commentsRepository.save(comment);
  }

  async remove(id: string) {
    const comment = await this.findOne(id);
    await this.commentsRepository.remove(comment);
    return { deleted: true };
  }
}
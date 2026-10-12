import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { Comments, GroupMembers, Post, User } from '../../entities';
import { assertGroupMember } from '../common/assert-group-member';
import { assertPostExists } from '../common/assert-post-exists';
import { assertUserExists } from '../common/assert-user-exists';
import { notifyUser } from '../../social/notifications/notify-user';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comments)
    private readonly commentsRepository: Repository<Comments>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(GroupMembers)
    private readonly groupMembersRepository: Repository<GroupMembers>,
  ) {}

  // comentar / responder (con parent_comment_id) / comentar en un grupo.
  async create(createCommentDto: CreateCommentDto) {
    const post = await this.postRepository.findOneBy({ id: createCommentDto.post_id });

    if (!post) {
      throw new NotFoundException(`Post with id ${createCommentDto.post_id} not found`);
    }

    await assertUserExists(this.userRepository, createCommentDto.user_id);

    // en un post de grupo solo comentan los miembros.
    if (post.group_id) {
      await assertGroupMember(this.groupMembersRepository, post.group_id, createCommentDto.user_id);
    }

    // la respuesta debe ser a un comentario del mismo post.
    if (createCommentDto.parent_comment_id) {
      const parent = await this.commentsRepository.findOneBy({ id: createCommentDto.parent_comment_id });

      if (!parent) {
        throw new NotFoundException(`Comment with id ${createCommentDto.parent_comment_id} not found`);
      }

      if (parent.post_id !== post.id) {
        throw new BadRequestException('You can only reply to comments on the same post');
      }
    }

    const comment = this.commentsRepository.create(createCommentDto);
    const saved = await this.commentsRepository.save(comment);
    const created = await this.findOne(saved.id);

    // aviso al autor del post (si tiene activadas las notificaciones de comentarios)
    await notifyUser(this.commentsRepository, {
      userId: post.user_id,
      actorId: createCommentDto.user_id,
      preference: 'notify_comments',
      type: 'new_comment',
      referenceType: 'post',
      referenceId: post.id,
      message: `${created.user.username} commented on your post`,
    });
    return created;
  }

  async findAllByPost(postId: string) {
    await assertPostExists(this.postRepository, postId);

    // Solo comentarios raíz, cada uno trae sus respuestas.
    return this.commentsRepository.find({
      where: { post_id: postId, parent_comment_id: IsNull() },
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
      throw new NotFoundException(`Comment with id ${id} not found`);
    }

    return comment;
  }

  async update(id: string, updateCommentDto: UpdateCommentDto, currentUser: User) {
    const comment = await this.findOne(id);
    // solo el autor edita su comentario
    if (comment.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    if (Object.keys(updateCommentDto).length > 0) {
      await this.commentsRepository.update(id, updateCommentDto);
    }
    return this.findOne(id);
  }

  // Al borrar un comentario se borra toda su cadena de respuestas (respuestas de respuestas también);
  // si queda alguna, su FK al comentario borrado da 500.
  async remove(id: string, currentUser: User) {
    const comment = await this.findOne(id);
    // el autor o un admin que modera
    if (
      comment.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    // Se recorre nivel por nivel juntando los ids de todas las respuestas descendientes.
    const ids = [id];
    let nivel = [id];
    while (nivel.length > 0) {
      const hijos = await this.commentsRepository.find({
        where: { parent_comment_id: In(nivel) },
        select: { id: true },
      });
      nivel = hijos.map((c) => c.id);
      ids.push(...nivel);
    }

    // Un solo DELETE: Postgres revisa los FK al final de la sentencia, así que el orden no importa.
    await this.commentsRepository.delete({ id: In(ids) });
    return { deleted: true };
  }
}

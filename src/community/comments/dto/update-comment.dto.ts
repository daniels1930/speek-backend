import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateCommentDto } from './create-comment.dto';

// No se puede reasignar el post, el autor ni el comentario padre al editar.
export class UpdateCommentDto extends PartialType(
  OmitType(CreateCommentDto, ['post_id', 'user_id', 'parent_comment_id'] as const),
) {}
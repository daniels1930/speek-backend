import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreatePostDto } from './create-post.dto';

// No se puede reasignar el dueño de un post al editarlo, por eso se excluye user_id.
export class UpdatePostDto extends PartialType(OmitType(CreatePostDto, ['user_id'] as const)) {}
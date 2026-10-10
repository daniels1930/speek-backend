import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Post } from '../../entities';

// 404 si el post no existe.
export async function assertPostExists(
  postRepository: Repository<Post>,
  postId: string,
) {
  const exists = await postRepository.existsBy({ id: postId });

  if (!exists) {
    throw new NotFoundException(`Post with id ${postId} not found`);
  }
}

import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User } from '../../entities';

// 404 si el usuario no existe (sin esto, el FK de la base de datos responde 500).
export async function assertUserExists(
  userRepository: Repository<User>,
  userId: string,
) {
  const exists = await userRepository.existsBy({ id: userId });

  if (!exists) {
    throw new NotFoundException(`User with id ${userId} not found`);
  }
}

import { ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { GroupMembers } from '../../entities';

// solo los miembros del grupo pueden publicar y comentar en él. 403 si no es miembro.
export async function assertGroupMember(
  groupMembersRepository: Repository<GroupMembers>,
  groupId: string,
  userId: string,
) {
  const isMember = await groupMembersRepository.existsBy({
    group_id: groupId,
    user_id: userId,
  });

  if (!isMember) {
    throw new ForbiddenException(
      'You must be a group member to participate',
    );
  }
}

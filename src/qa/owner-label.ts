import { Answers } from '../entities/answers.entity';

// la etiqueta OWNER solo aparece cuando quien responde es el dueño del vehículo
export function withOwnerLabel(answer: Answers, carOwnerId: string) {
  const isOwner = answer.user_id === carOwnerId;
  return { ...answer, is_owner: isOwner, label: isOwner ? 'OWNER' : null };
}

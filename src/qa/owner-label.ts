import { Answers } from '../entities/answers.entity';

// la etiqueta OWNER solo aparece cuando quien responde es el dueño del vehículo.
// También resume los likes: cuántos tiene y quiénes se los dieron (para pintar el corazón)
export function withOwnerLabel(answer: Answers, carOwnerId: string) {
  const isOwner = answer.user_id === carOwnerId;
  const { likes, ...rest } = answer;
  return {
    ...rest,
    is_owner: isOwner,
    label: isOwner ? 'OWNER' : null,
    likes_count: likes?.length ?? 0,
    liked_by: (likes ?? []).map((like) => like.user_id),
  };
}

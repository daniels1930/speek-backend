// Crea una notificación automática respetando las preferencias del usuario.
// Recibe cualquier cosa con .query (DataSource, EntityManager o un Repository) para poder
// usarse dentro o fuera de una transacción.
type Db = { query: (sql: string, params?: unknown[]) => Promise<any> };

export type NotificationPreference =
  'notify_questions' | 'notify_follows' | 'notify_comments' | 'notify_likes';

export async function notifyUser(
  db: Db,
  options: {
    userId: string; // a quién le llega
    actorId: string; // quién hizo la acción (nadie se notifica a sí mismo)
    preference: NotificationPreference;
    type: string;
    referenceType: string;
    referenceId: string;
    message: string;
  },
) {
  if (options.userId === options.actorId) {
    return;
  }
  // preference viene de un tipo cerrado (no del cliente), por eso se puede poner en el SQL
  const [user] = await db.query(
    `SELECT "${options.preference}" AS enabled FROM "User" WHERE id = $1`,
    [options.userId],
  );
  if (!user?.enabled) {
    return;
  }
  await db.query(
    'INSERT INTO "Notifications"("user_id", "type", "reference_type", "reference_id", "message") VALUES ($1, $2, $3, $4, $5)',
    [
      options.userId,
      options.type,
      options.referenceType,
      options.referenceId,
      options.message,
    ],
  );
}

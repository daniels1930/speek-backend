import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notifications } from '../../entities/notifications.entity';
import { User } from '../../entities/user.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';

// Notificaciones del usuario (ej. alguien preguntó sobre tu vehículo).
@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notifications)
    private readonly notificationsRepository: Repository<Notifications>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private async buscarUsuario(userId: string) {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException(`User with id ${userId} not found`);
    return user;
  }

  // user_id es insert:false -> INSERT a mano.
  async create(dto: CreateNotificationDto) {
    await this.buscarUsuario(dto.user_id);

    const filas = await this.notificationsRepository.query(
      'INSERT INTO "public"."Notifications"("user_id", "type", "reference_type", "reference_id", "message") VALUES ($1, $2, $3, $4, $5) RETURNING "id"',
      [dto.user_id, dto.type, dto.reference_type ?? null, dto.reference_id ?? null, dto.message],
    );
    return this.findOne(filas[0].id);
  }

  // ?user_id=X para las de un usuario. ?is_read=false para solo las no leídas.
  findAll(userId?: string, isRead?: string) {
    const where: Record<string, unknown> = {};
    if (userId) where.user_id = userId;
    if (isRead !== undefined) where.is_read = isRead === 'true';

    return this.notificationsRepository.find({ where, order: { created_at: 'DESC' } });
  }

  async findOne(id: string, currentUser?: User) {
    const notification = await this.notificationsRepository.findOneBy({ id });
    if (!notification) throw new NotFoundException(`Notification with id ${id} not found`);
    // cada usuario solo ve sus notificaciones
    if (currentUser && notification.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    return notification;
  }

  // En la práctica, lo único que se edita es marcarla como leída.
  async update(id: string, dto: UpdateNotificationDto, currentUser: User) {
    const notification = await this.findOne(id, currentUser);
    if (dto.is_read !== undefined) notification.is_read = dto.is_read;
    return this.notificationsRepository.save(notification);
  }

  async remove(id: string, currentUser: User) {
    const notification = await this.findOne(id, currentUser);
    return this.notificationsRepository.remove(notification);
  }
}

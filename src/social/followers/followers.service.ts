import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Followers } from '../../entities/followers.entity';
import { User } from '../../entities/user.entity';
import { notifyUser } from '../notifications/notify-user';
import { CreateFollowerDto } from './dto/create-follower.dto';
import { UpdateFollowerDto } from './dto/update-follower.dto';

// Seguir / dejar de seguir usuarios.
@Injectable()
export class FollowersService {
  constructor(
    @InjectRepository(Followers)
    private readonly followersRepository: Repository<Followers>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private async buscarUsuario(userId: string) {
    const user = await this.userRepository.findOneBy({ id: userId });
    if (!user) throw new NotFoundException(`User with id ${userId} not found`);
    return user;
  }

  // Ambas columnas son insert:false -> INSERT a mano.
  async create(dto: CreateFollowerDto) {
    if (dto.follower_user_id === dto.followed_user_id) {
      throw new BadRequestException('A user cannot follow themselves');
    }
    await this.buscarUsuario(dto.follower_user_id);
    await this.buscarUsuario(dto.followed_user_id);

    const yaSigue = await this.followersRepository.findOneBy({
      follower_user_id: dto.follower_user_id,
      followed_user_id: dto.followed_user_id,
    });
    if (yaSigue) {
      throw new ConflictException('You already follow this user');
    }

    const filas = await this.followersRepository.query(
      'INSERT INTO "public"."Followers"("follower_user_id", "followed_user_id") VALUES ($1, $2) RETURNING "id"',
      [dto.follower_user_id, dto.followed_user_id],
    );
    const follow = await this.findOne(filas[0].id);

    // aviso al seguido (si tiene activadas las notificaciones de seguidores)
    await notifyUser(this.followersRepository, {
      userId: dto.followed_user_id,
      actorId: dto.follower_user_id,
      preference: 'notify_follows',
      type: 'new_follower',
      referenceType: 'user',
      referenceId: filas[0].id,
      message: `${follow.follower_user.username} started following you`,
    });
    return follow;
  }

  // ?followed_user_id=X -> seguidores de X. ?follower_user_id=X -> a quién sigue X.
  findAll(followerUserId?: string, followedUserId?: string) {
    const where: Record<string, string> = {};
    if (followerUserId) where.follower_user_id = followerUserId;
    if (followedUserId) where.followed_user_id = followedUserId;

    return this.followersRepository.find({
      where,
      relations: { follower_user: true, followed_user: true },
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string) {
    const follow = await this.followersRepository.findOne({
      where: { id },
      relations: { follower_user: true, followed_user: true },
    });
    if (!follow) throw new NotFoundException(`Follow relation with id ${id} not found`);
    return follow;
  }

  update(_id: string, _dto: UpdateFollowerDto) {
    throw new BadRequestException('A follow relation cannot be edited. Unfollow and follow again if needed');
  }

  // Dejar de seguir: solo quien sigue
  async remove(id: string, currentUser: User) {
    const follow = await this.findOne(id);
    if (follow.follower_user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    return this.followersRepository.remove(follow);
  }
}

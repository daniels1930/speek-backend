import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Followers } from '../../entities/followers.entity';
import { User } from '../../entities/user.entity';
import { CreateFollowerDto } from './dto/create-follower.dto';
import { UpdateFollowerDto } from './dto/update-follower.dto';

// Seguir / dejar de seguir usuarios (SUP-97, SUP-98).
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
    if (!user) throw new NotFoundException(`No existe un usuario con id ${userId}`);
    return user;
  }

  // Ambas columnas son insert:false -> INSERT a mano.
  async create(dto: CreateFollowerDto) {
    if (dto.follower_user_id === dto.followed_user_id) {
      throw new BadRequestException('Un usuario no puede seguirse a sí mismo');
    }
    await this.buscarUsuario(dto.follower_user_id);
    await this.buscarUsuario(dto.followed_user_id);

    const yaSigue = await this.followersRepository.findOneBy({
      follower_user_id: dto.follower_user_id,
      followed_user_id: dto.followed_user_id,
    });
    if (yaSigue) {
      throw new ConflictException('Ya sigues a este usuario');
    }

    const filas = await this.followersRepository.query(
      'INSERT INTO "public"."Followers"("follower_user_id", "followed_user_id") VALUES ($1, $2) RETURNING "id"',
      [dto.follower_user_id, dto.followed_user_id],
    );
    return this.findOne(filas[0].id);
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
    if (!follow) throw new NotFoundException(`No existe una relación de seguimiento con id ${id}`);
    return follow;
  }

  update(_id: string, _dto: UpdateFollowerDto) {
    throw new BadRequestException('Un seguimiento no se edita: deja de seguir y vuelve a seguir si es necesario');
  }

  async remove(id: string) {
    const follow = await this.findOne(id);
    return this.followersRepository.remove(follow);
  }
}

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, ILike, Repository } from 'typeorm';

import { Car } from '../../entities/car.entity';
import { Followers } from '../../entities/followers.entity';
import { GroupMembers } from '../../entities/groupmembers.entity';
import { Post } from '../../entities/post.entity';
import { Roles } from '../../entities/roles.entity';
import { User, UserStatus } from '../../entities/user.entity';

import { AssignRoleDto } from './dto/assign-role.dto';
import { ChangeEmailDto } from './dto/change-email.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CloseAccountDto } from './dto/close-account.dto';
import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';
import { UpdateNotificationSettingsDto } from './dto/update-notification-settings.dto';
import { UpdatePrivacyDto } from './dto/update-privacy.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

export const SALT_ROUNDS = 10;

// Columnas con select: false en la entidad (no salen en las relaciones públicas).
// Se piden a propósito solo en las consultas de la propia cuenta, el login y el admin
const PRIVATE_COLUMNS = [
  'email', 'role_id', 'status', 'token_version', 'has_completed_onboarding', 'has_vehicle',
  'show_email', 'show_vehicles', 'show_posts', 'show_groups',
  'notify_questions', 'notify_follows', 'notify_comments', 'notify_likes',
].map((column) => `user.${column}`);

// Con target ES2023 los campos opcionales del DTO existen aunque el cliente no los mande
// (valen undefined): se dejan solo los que traen valor; si no, update() recibe un objeto
// sin cambios y TypeORM lanza error (500)
function definedFields<T extends object>(dto: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(dto).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}
const DEFAULT_PROFILE_PICTURE = 'https://ui-avatars.com/api/?background=1f2937&color=ffffff&name=';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Roles)
    private readonly rolesRepository: Repository<Roles>,
    @InjectRepository(Car)
    private readonly carRepository: Repository<Car>,
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(GroupMembers)
    private readonly groupMembersRepository: Repository<GroupMembers>,
    @InjectRepository(Followers)
    private readonly followersRepository: Repository<Followers>,
    private readonly dataSource: DataSource,
  ) {}

  // ---------------------------------------------------------------- usado por auth

  // Usuario con rol y permisos (lo que queda en req.user), con sus columnas privadas
  findForAuth(id: string) {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect(PRIVATE_COLUMNS)
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.role_permissions', 'rolePermission')
      .leftJoinAndSelect('rolePermission.permission', 'permission')
      .where('user.id = :id', { id })
      .getOne();
  }

  // Login con correo o username. password_hash y las columnas privadas se piden a propósito
  findForLogin(login: string) {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password_hash')
      .addSelect(PRIVATE_COLUMNS)
      .leftJoinAndSelect('user.role', 'role')
      .leftJoinAndSelect('role.role_permissions', 'rolePermission')
      .leftJoinAndSelect('rolePermission.permission', 'permission')
      .where(
        'LOWER(user.email) = LOWER(:login) OR LOWER(user.username) = LOWER(:login)',
        {
          login,
        },
      )
      .getOne();
  }

  // crea el usuario con rol "user" y la contraseña hasheada
  async register(data: {
    name: string;
    username: string;
    email: string;
    password: string;
    picture?: string;
  }) {
    await this.assertEmailAvailable(data.email);
    await this.assertUsernameAvailable(data.username);

    const role = await this.rolesRepository.findOneBy({ role_name: 'user' });
    if (!role) {
      throw new NotFoundException(
        'The "user" role does not exist. Load the seed (db/scripts/inserts.sql)',
      );
    }

    const newUser = this.userRepository.create({
      name: data.name,
      username: data.username,
      email: data.email.toLowerCase(),
      picture:
        data.picture ?? `${DEFAULT_PROFILE_PICTURE}${encodeURIComponent(data.name)}`,
      password_hash: await bcrypt.hash(data.password, SALT_ROUNDS),
      role,
    });
    await this.userRepository.save(newUser);
    return this.findForAuth(newUser.id);
  }

  // ---------------------------------------------------------------- validaciones

  private async assertEmailAvailable(email: string, exceptUserId?: string) {
    const existing = await this.userRepository.findOne({
      where: { email: ILike(email) },
    });
    if (existing && existing.id !== exceptUserId) {
      throw new ConflictException('An account with this email already exists');
    }
  }

  private async assertUsernameAvailable(
    username: string,
    exceptUserId?: string,
  ) {
    const existing = await this.userRepository.findOne({
      where: { username: ILike(username) },
    });
    if (existing && existing.id !== exceptUserId) {
      throw new ConflictException('This username is already in use');
    }
  }

  // Compara la contraseña con el hash guardado (pidiendo password_hash a propósito)
  private async assertPassword(userId: string, password: string) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password_hash')
      .where('user.id = :userId', { userId })
      .getOne();
    if (
      !user?.password_hash ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      throw new UnauthorizedException('Password is incorrect');
    }
  }

  // trae las columnas privadas: el perfil público decide qué mostrar según la privacidad
  private async findActive(id: string) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect(PRIVATE_COLUMNS)
      .leftJoinAndSelect('user.role', 'role')
      .where('user.id = :id', { id })
      .getOne();
    // una cuenta cerrada no se muestra a nadie
    if (!user || user.status === UserStatus.Closed) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return user;
  }

  // ---------------------------------------------------------------- perfil

  // Contenido del perfil: vehículos, builds, publicaciones, grupos y conexiones
  private async profileContent(userId: string) {
    const cars = await this.carRepository.find({
      where: { user: { id: userId } },
      relations: { modifications: { modification_catalog: true } },
      order: { is_principal: 'DESC', created_at: 'ASC' },
    });
    const posts = await this.postRepository.find({
      where: { user_id: userId },
      relations: { media: true, car: true, group: true },
      order: { created_at: 'DESC' },
    });
    const memberships = await this.groupMembersRepository.find({
      where: { user_id: userId },
      relations: { group: true },
      order: { joined_at: 'DESC' },
    });
    const followers = await this.followersRepository.count({
      where: { followed_user_id: userId },
    });
    const following = await this.followersRepository.count({
      where: { follower_user_id: userId },
    });

    return {
      vehicles: cars.map(({ modifications, ...car }) => car),
      // build = vehículos que tienen modificaciones registradas
      builds: cars
        .filter((car) => car.modifications.length > 0)
        .map((car) => ({
          car_id: car.id,
          name: car.name,
          modifications: car.modifications,
        })),
      posts,
      groups: memberships.map((membership) => membership.group),
      followers_count: followers,
      following_count: following,
    };
  }

  // mi perfil (todo, incluida mi configuración)
  async getMe(currentUser: User) {
    const user = await this.findActive(currentUser.id);
    return {
      ...user,
      permissions:
        currentUser.role?.role_permissions?.map(
          (rolePermission) => rolePermission.permission.code,
        ) ?? [],
      ...(await this.profileContent(user.id)),
    };
  }

  // perfil de otro usuario, respetando su privacidad
  async getPublicProfile(id: string) {
    const user = await this.findActive(id);
    const content = await this.profileContent(user.id);

    return {
      id: user.id,
      name: user.name,
      username: user.username,
      picture: user.picture,
      bio: user.bio,
      created_at: user.created_at,
      email: user.show_email ? user.email : undefined,
      vehicles: user.show_vehicles ? content.vehicles : [],
      builds: user.show_vehicles ? content.builds : [],
      posts: user.show_posts ? content.posts : [],
      groups: user.show_groups ? content.groups : [],
      followers_count: content.followers_count,
      following_count: content.following_count,
    };
  }

  // el frontend decide la pantalla; el backend conserva la decisión.
  async completeOnboarding(currentUser: User, dto: CompleteOnboardingDto) {
    await this.userRepository.update(currentUser.id, {
      has_vehicle: dto.has_vehicle,
      has_completed_onboarding: true,
    });

    return {
      has_completed_onboarding: true,
      has_vehicle: dto.has_vehicle,
      next_step: dto.has_vehicle ? 'add_vehicle' : 'community',
    };
  }

  // editar foto, nombre, username y biografía
  async updateProfile(currentUser: User, dto: UpdateProfileDto) {
    if (dto.username) {
      await this.assertUsernameAvailable(dto.username, currentUser.id);
    }
    // si no llegó ningún cambio, se devuelve tal cual
    const changes = definedFields(dto);
    if (Object.keys(changes).length > 0) {
      await this.userRepository.update(currentUser.id, changes);
    }
    return this.findActive(currentUser.id);
  }

  // ---------------------------------------------------------------- configuración

  // contraseña actual + nueva + confirmación
  async changePassword(currentUser: User, dto: ChangePasswordDto) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException(
        'The new password and its confirmation do not match',
      );
    }
    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException(
        'The new password must be different from the current password',
      );
    }
    await this.assertPassword(currentUser.id, dto.currentPassword);

    await this.userRepository.update(currentUser.id, {
      password_hash: await bcrypt.hash(dto.newPassword, SALT_ROUNDS),
    });
    return { message: 'Password updated successfully' };
  }

  // cambiar el correo (formato válido, que no esté usado, confirmando con la contraseña)
  async changeEmail(currentUser: User, dto: ChangeEmailDto) {
    await this.assertPassword(currentUser.id, dto.password);
    await this.assertEmailAvailable(dto.email, currentUser.id);

    await this.userRepository.update(currentUser.id, {
      email: dto.email.toLowerCase(),
    });
    return this.findActive(currentUser.id);
  }

  // privacidad del perfil
  async updatePrivacy(currentUser: User, dto: UpdatePrivacyDto) {
    const changes = definedFields(dto);
    if (Object.keys(changes).length > 0) {
      await this.userRepository.update(currentUser.id, changes);
    }
    const user = await this.findActive(currentUser.id);
    return {
      show_email: user.show_email,
      show_vehicles: user.show_vehicles,
      show_posts: user.show_posts,
      show_groups: user.show_groups,
    };
  }

  // preferencias de notificaciones
  async updateNotificationSettings(
    currentUser: User,
    dto: UpdateNotificationSettingsDto,
  ) {
    const changes = definedFields(dto);
    if (Object.keys(changes).length > 0) {
      await this.userRepository.update(currentUser.id, changes);
    }
    const user = await this.findActive(currentUser.id);
    return {
      notify_questions: user.notify_questions,
      notify_follows: user.notify_follows,
      notify_comments: user.notify_comments,
      notify_likes: user.notify_likes,
    };
  }

  // cerrar la cuenta. Queda en estado "closed": no puede entrar y su perfil deja de verse
  async closeAccount(currentUser: User, dto: CloseAccountDto) {
    await this.assertPassword(currentUser.id, dto.password);
    await this.userRepository.update(currentUser.id, {
      status: UserStatus.Closed,
    });
    return { message: 'Your account has been closed' };
  }

  // ---------------------------------------------------------------- administración

  // listado completo de usuarios (filtros opcionales por texto y estado). El admin sí ve el email
  findAll(search?: string, status?: UserStatus) {
    const query = this.userRepository
      .createQueryBuilder('user')
      .addSelect(PRIVATE_COLUMNS)
      .leftJoinAndSelect('user.role', 'role')
      .orderBy('user.created_at', 'DESC');

    if (status) {
      query.andWhere('user.status = :status', { status });
    }
    if (search?.trim()) {
      query.andWhere(
        '(user.username ILIKE :search OR user.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search.trim()}%` },
      );
    }
    return query.getMany();
  }

  // El admin no puede suspenderse, quitarse el rol ni borrarse a sí mismo
  private assertNotSelf(targetId: string, currentUser: User) {
    if (targetId === currentUser.id) {
      throw new ForbiddenException(
        'You cannot perform this action on your own account',
      );
    }
  }

  // suspender / reactivar una cuenta
  async setStatus(
    id: string,
    status: UserStatus.Active | UserStatus.Suspended,
    currentUser: User,
  ) {
    this.assertNotSelf(id, currentUser);
    const user = await this.findActive(id);
    if (user.status === status) {
      throw new ConflictException(
        status === UserStatus.Suspended
          ? 'The account is already suspended'
          : 'The account is already active',
      );
    }
    await this.userRepository.update(id, { status });
    return this.findActive(id);
  }

  // asignar un rol (ej. admin) a otro usuario
  async assignRole(id: string, dto: AssignRoleDto, currentUser: User) {
    this.assertNotSelf(id, currentUser);
    await this.findActive(id);

    const role = await this.rolesRepository.findOneBy({ role_name: dto.role });
    if (!role) {
      throw new NotFoundException(`Role "${dto.role}" does not exist`);
    }
    await this.userRepository.update(id, { role });
    return this.findActive(id);
  }

  // resumen para el panel de administración
  async adminSummary() {
    const count = async (table: string) =>
      Number(
        (await this.dataSource.query(`SELECT COUNT(*) AS n FROM "${table}"`))[0]
          .n,
      );
    const byStatus: { status: string; n: string }[] =
      await this.dataSource.query(
        'SELECT status, COUNT(*) AS n FROM "User" GROUP BY status',
      );

    return {
      users: Object.fromEntries(
        byStatus.map((row) => [row.status, Number(row.n)]),
      ),
      vehicles: await count('Car'),
      posts: await count('Post'),
      groups: await count('Group'),
      products: await count('Product'),
      orders: await count('Orders'),
    };
  }

  // eliminar permanentemente una cuenta con TODO su contenido, en una transacción.
  // El orden importa por las llaves foráneas: primero lo que depende de sus cosas y luego sus cosas
  async remove(id: string, currentUser: User) {
    this.assertNotSelf(id, currentUser);
    const user = await this.userRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }

    await this.dataSource.transaction(async (manager) => {
      const run = (sql: string) => manager.query(sql, [id]);
      const myPosts = 'SELECT id FROM "Post" WHERE user_id = $1';
      const myCars = 'SELECT id FROM "Car" WHERE user_id = $1';
      const myGroups = 'SELECT id FROM "Group" WHERE creator_id = $1';

      // interacciones mías y sobre mis publicaciones
      await run(
        `DELETE FROM "Likes" WHERE user_id = $1 OR post_id IN (${myPosts})`,
      );
      await run(
        `DELETE FROM "SavedPost" WHERE user_id = $1 OR post_id IN (${myPosts})`,
      );
      // mis comentarios, los de mis posts y todas sus respuestas (en cadena)
      await run(`WITH RECURSIVE tree AS (
          SELECT id FROM "Comments" WHERE user_id = $1 OR post_id IN (${myPosts})
          UNION SELECT c.id FROM "Comments" c JOIN tree t ON c.parent_comment_id = t.id
        ) DELETE FROM "Comments" WHERE id IN (SELECT id FROM tree)`);
      await run(`DELETE FROM "PostMedia" WHERE post_id IN (${myPosts})`);
      // posts de otros que apuntan a mis vehículos o a mis grupos: se quedan, sin esa asociación
      await run(
        `UPDATE "Post" SET car_id = NULL WHERE car_id IN (${myCars}) AND user_id <> $1`,
      );
      await run(
        `UPDATE "Post" SET group_id = NULL WHERE group_id IN (${myGroups}) AND user_id <> $1`,
      );
      await run('DELETE FROM "Post" WHERE user_id = $1');

      // preguntas y respuestas: las mías y las que hicieron sobre mis vehículos
      const questions = `SELECT id FROM "Question" WHERE from_user_id = $1 OR car_id IN (${myCars})`;
      await run(
        `DELETE FROM "Answers" WHERE user_id = $1 OR question_id IN (${questions})`,
      );
      await run(
        `DELETE FROM "Question" WHERE from_user_id = $1 OR car_id IN (${myCars})`,
      );

      // social
      await run(
        'DELETE FROM "Followers" WHERE follower_user_id = $1 OR followed_user_id = $1',
      );
      await run(
        `DELETE FROM "GroupMembers" WHERE user_id = $1 OR group_id IN (${myGroups})`,
      );
      await run('DELETE FROM "Group" WHERE creator_id = $1');
      await run('DELETE FROM "Notifications" WHERE user_id = $1');

      // tienda
      await run('DELETE FROM "Cart" WHERE user_id = $1');
      await run(
        'DELETE FROM "OrderItems" WHERE order_id IN (SELECT id FROM "Orders" WHERE user_id = $1)',
      );
      await run('DELETE FROM "Orders" WHERE user_id = $1');

      // vehículos (fotos, build y guardados se van en cascada) y garage
      await run('DELETE FROM "SavedCars" WHERE user_id = $1');
      await run('DELETE FROM "Car" WHERE user_id = $1');
      await run('DELETE FROM "Garage" WHERE user_id = $1');

      await run('DELETE FROM "User" WHERE id = $1');
    });
    return { id, message: 'Account permanently deleted' };
  }
}

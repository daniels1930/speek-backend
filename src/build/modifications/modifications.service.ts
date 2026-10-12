import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';

import { ModificationCatalog } from '../../entities/modificationcatalog.entity';
import {
  Modifications,
  ModificationStatus,
} from '../../entities/modifications.entity';
import { Product } from '../../entities/product.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';
import { CarService } from '../../vehicles/car/car.service';
import { ModificationCatalogService } from '../modification-catalog/modification-catalog.service';

import { CreateModificationDto } from './dto/create-modification.dto';
import { CreateModificationFromProductDto } from './dto/create-modification-from-product.dto';
import { UpdateModificationDto } from './dto/update-modification.dto';

@Injectable()
export class ModificationsService {
  constructor(
    @InjectRepository(Modifications)
    private readonly modificationsRepository: Repository<Modifications>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(ModificationCatalog)
    private readonly modificationCatalogRepository: Repository<ModificationCatalog>,
    private carService: CarService,
    private modificationCatalogService: ModificationCatalogService,
  ) {}

  // Agrega una modificación al build de un vehículo
  async create(
    createModificationDto: CreateModificationDto,
    currentUser: User,
  ) {
    // findOne lanza NotFoundException si el vehículo o el tipo de modificación no existen
    const car = await this.carService.findOne(createModificationDto.carId);
    // solo el dueño del vehículo arma su build
    if (car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }
    const modificationCatalog = await this.modificationCatalogService.findOne(
      createModificationDto.modificationCatalogId,
    );

    const newModification = this.modificationsRepository.create({
      ...createModificationDto,
      name: createModificationDto.name ?? modificationCatalog.name, // nombre propio o el del catálogo
      price: createModificationDto.price?.toString(), // la columna es numeric, TypeORM la maneja como string
      car,
      modification_catalog: modificationCatalog,
    });
    return await this.modificationsRepository.save(newModification);
  }

  // Categoría del Shop -> categoría del catálogo del build (Accessories no existe en el build -> Other)
  private static readonly SHOP_TO_BUILD_CATEGORY: Record<string, string> = {
    Accessories: 'Other',
  };

  // si no se manda el tipo de catálogo, se toma uno de la misma categoría del producto (o "Other")
  private async catalogForProduct(product: Product) {
    const shopCategory = product.category?.name;
    const buildCategory = shopCategory
      ? (ModificationsService.SHOP_TO_BUILD_CATEGORY[shopCategory] ??
        shopCategory)
      : 'Other';

    const catalog =
      (await this.modificationCatalogRepository.findOne({
        where: { category: ILike(buildCategory) },
        order: { id: 'ASC' },
      })) ??
      (await this.modificationCatalogRepository.findOne({
        where: { category: 'Other' },
        order: { id: 'ASC' },
      }));
    if (!catalog) {
      throw new NotFoundException(
        'There is no modification catalog item for this product category',
      );
    }
    return catalog;
  }

  // Agrega al build un producto encontrado en el Shop sin digitar sus datos.
  // Nombre, descripción, precio y categoría salen del producto. Siempre queda como "planned"
  async createFromProduct(
    createModificationFromProductDto: CreateModificationFromProductDto,
    currentUser: User,
  ) {
    const car = await this.carService.findOne(
      createModificationFromProductDto.carId,
    );
    if (car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    const product = await this.productRepository.findOne({
      where: { id: String(createModificationFromProductDto.productId) },
      relations: { category: true },
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const modificationCatalog =
      createModificationFromProductDto.modificationCatalogId
        ? await this.modificationCatalogService.findOne(
            createModificationFromProductDto.modificationCatalogId,
          )
        : await this.catalogForProduct(product);

    const newModification = this.modificationsRepository.create({
      name: product.name,
      brand: createModificationFromProductDto.brand,
      description: product.description,
      price: product.price,
      status: ModificationStatus.Planned,
      car,
      modification_catalog: modificationCatalog,
      product,
    });
    return await this.modificationsRepository.save(newModification);
  }

  findAll() {
    return this.modificationsRepository.find({
      relations: {
        car: true,
        modification_catalog: true,
      },
    });
  }

  async findOne(id: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const modification = await this.modificationsRepository.findOne({
      where: { id: String(id) },
      relations: {
        car: true,
        modification_catalog: true,
        product: true,
        photos: true,
      },
    });
    if (!modification) {
      throw new NotFoundException(`Modification with id ${id} not found`);
    }
    return modification;
  }

  // CURRENT BUILD / PLANNED: modificaciones de un vehículo según su estado
  async findByCarAndStatus(carId: number, status: ModificationStatus) {
    await this.carService.findOne(carId);

    return await this.modificationsRepository.find({
      where: { car: { id: String(carId) }, status },
      relations: { modification_catalog: true, photos: true },
      order: { install_date: 'ASC', created_at: 'ASC' },
    });
  }

  // Historial del build: instaladas y planeadas, en orden cronológico
  async findHistory(carId: number) {
    await this.carService.findOne(carId);

    return await this.modificationsRepository.find({
      where: { car: { id: String(carId) } },
      relations: { modification_catalog: true, photos: true },
      order: { install_date: 'ASC', created_at: 'ASC' },
    });
  }

  // Edita una modificación, permitiendo cambiar su tipo de catálogo
  async update(
    id: number,
    updateModificationDto: UpdateModificationDto,
    currentUser: User,
  ) {
    // findOne trae el vehículo para saber de quién es (404 si no existe)
    if ((await this.findOne(id)).car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    const modification = await this.modificationsRepository.findOneBy({
      id: String(id),
    });
    if (!modification) {
      throw new NotFoundException('Modification not found');
    }

    if (updateModificationDto.modificationCatalogId) {
      const modificationCatalog = await this.modificationCatalogService.findOne(
        updateModificationDto.modificationCatalogId,
      );
      modification.modification_catalog = modificationCatalog;
    }

    return await this.modificationsRepository.save({
      ...modification,
      ...updateModificationDto,
      price:
        updateModificationDto.price !== undefined
          ? updateModificationDto.price.toString()
          : modification.price,
    });
  }

  // Pasa una modificación de "planned" a "installed" (la mueve de PLANNED a CURRENT BUILD)
  async install(id: number, currentUser: User) {
    if ((await this.findOne(id)).car.user_id !== currentUser.id) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    const modification = await this.modificationsRepository.findOneBy({
      id: String(id),
    });
    if (!modification) {
      throw new NotFoundException('Modification not found');
    }
    if (modification.status === ModificationStatus.Installed) {
      throw new ConflictException('This modification is already installed');
    }

    modification.status = ModificationStatus.Installed;
    // si no tenía fecha de instalación, se toma la de hoy
    if (!modification.install_date) {
      modification.install_date = new Date().toISOString().slice(0, 10);
    }
    return await this.modificationsRepository.save(modification);
  }

  // Elimina una modificación (sus fotos se borran en cascada).
  // Las preguntas vinculadas siguen siendo del vehículo: solo se desvinculan de la modificación
  async remove(id: number, currentUser: User) {
    // el dueño (o un admin que modera); findOne da 404 si no existe
    if (
      (await this.findOne(id)).car.user_id !== currentUser.id &&
      !currentUser.role?.role_permissions?.some(
        (rolePermission) => rolePermission.permission.code === 'moderate_content',
      )
    ) {
      throw new ForbiddenException('Only the owner can perform this action');
    }

    await this.questionRepository.update(
      { modification_id: String(id) },
      { modification_id: null },
    );

    const result = await this.modificationsRepository.delete(id);
    // si no borró nada es porque no existía -> 404
    if (!result.affected) {
      throw new NotFoundException(`Modification with id ${id} not found`);
    }
    return { id };
  }
}

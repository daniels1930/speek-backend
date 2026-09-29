import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  Modifications,
  ModificationStatus,
} from '../../entities/modifications.entity';
import { Product } from '../../entities/product.entity';
import { Question } from '../../entities/question.entity';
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
    private carService: CarService,
    private modificationCatalogService: ModificationCatalogService,
  ) {}

  // Agrega una modificación al build de un vehículo
  async create(createModificationDto: CreateModificationDto) {
    // findOne lanza NotFoundException si el vehículo o el tipo de modificación no existen
    const car = await this.carService.findOne(createModificationDto.carId);
    const modificationCatalog = await this.modificationCatalogService.findOne(
      createModificationDto.modificationCatalogId,
    );

    const newModification = this.modificationsRepository.create({
      ...createModificationDto,
      price: createModificationDto.price?.toString(), // la columna es numeric, TypeORM la maneja como string
      car,
      modification_catalog: modificationCatalog,
    });
    return await this.modificationsRepository.save(newModification);
  }

  // Agrega al build un producto encontrado en el Shop. Siempre queda como "planned"
  async createFromProduct(
    createModificationFromProductDto: CreateModificationFromProductDto,
  ) {
    const car = await this.carService.findOne(
      createModificationFromProductDto.carId,
    );
    const modificationCatalog = await this.modificationCatalogService.findOne(
      createModificationFromProductDto.modificationCatalogId,
    );

    const product = await this.productRepository.findOneBy({
      id: String(createModificationFromProductDto.productId),
    });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const newModification = this.modificationsRepository.create({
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
  async update(id: number, updateModificationDto: UpdateModificationDto) {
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
  async install(id: number) {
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
  // Las preguntas pertenecen al módulo qa, por eso no se borran desde aquí
  async remove(id: number) {
    const questionsCount = await this.questionRepository.count({
      where: { modification: { id: String(id) } },
    });
    if (questionsCount > 0) {
      throw new ConflictException(
        'Cannot delete: the modification has questions associated',
      );
    }

    const result = await this.modificationsRepository.delete(id);
    if (result.affected) {
      return { id };
    }
    return null;
  }
}

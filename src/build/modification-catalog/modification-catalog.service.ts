import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ModificationCatalog } from '../../entities/modificationcatalog.entity';
import { Modifications } from '../../entities/modifications.entity';

import { CreateModificationCatalogDto } from './dto/create-modification-catalog.dto';
import { UpdateModificationCatalogDto } from './dto/update-modification-catalog.dto';

@Injectable()
export class ModificationCatalogService {
  constructor(
    @InjectRepository(ModificationCatalog)
    private readonly modificationCatalogRepository: Repository<ModificationCatalog>,
    @InjectRepository(Modifications)
    private readonly modificationsRepository: Repository<Modifications>,
  ) {}

  // Crea un tipo de modificación del catálogo. El código es único
  async create(createModificationCatalogDto: CreateModificationCatalogDto) {
    const exists = await this.modificationCatalogRepository.existsBy({
      code: createModificationCatalogDto.code,
    });
    if (exists) {
      throw new ConflictException(
        'A modification catalog item with that code already exists',
      );
    }

    const newModificationCatalog = this.modificationCatalogRepository.create(
      createModificationCatalogDto,
    );
    return await this.modificationCatalogRepository.save(
      newModificationCatalog,
    );
  }

  // Lista el catálogo, opcionalmente filtrado por categoría
  async findAll(category?: string) {
    const where: any = {};

    if (category) {
      where.category = category;
    }

    return await this.modificationCatalogRepository.find({
      where,
      order: { category: 'ASC', name: 'ASC' },
    });
  }

  async findOne(id: number) {
    // los ids de las tablas son bigint, TypeORM los maneja como string
    const modificationCatalog =
      await this.modificationCatalogRepository.findOneBy({ id: String(id) });
    if (!modificationCatalog) {
      throw new NotFoundException(
        `ModificationCatalog with id ${id} not found`,
      );
    }
    return modificationCatalog;
  }

  async update(
    id: number,
    updateModificationCatalogDto: UpdateModificationCatalogDto,
  ) {
    const modificationCatalog = await this.findOne(id);

    if (
      updateModificationCatalogDto.code &&
      updateModificationCatalogDto.code !== modificationCatalog.code
    ) {
      const exists = await this.modificationCatalogRepository.existsBy({
        code: updateModificationCatalogDto.code,
      });
      if (exists) {
        throw new ConflictException(
          'A modification catalog item with that code already exists',
        );
      }
    }

    // update() con un objeto vacío lanza error (500): si no llegó nada, se devuelve tal cual
    if (Object.keys(updateModificationCatalogDto).length > 0) {
      await this.modificationCatalogRepository.update(
        id,
        updateModificationCatalogDto,
      );
    }
    return await this.modificationCatalogRepository.findOneBy({
      id: String(id),
    });
  }

  // No se permite borrar un tipo de modificación que ya está usado en algún build
  async remove(id: number) {
    const dependentCount = await this.modificationsRepository.count({
      where: { modification_catalog: { id: String(id) } },
    });
    if (dependentCount > 0) {
      throw new ConflictException(
        'Cannot delete: there are modifications using this catalog item',
      );
    }

    const result = await this.modificationCatalogRepository.delete(id);
    // si no borró nada es porque no existía -> 404
    if (!result.affected) {
      throw new NotFoundException(
        `ModificationCatalog with id ${id} not found`,
      );
    }
    return { id };
  }
}

import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ModificationCatalog } from '../../entities/modificationcatalog.entity';
import { Modifications } from '../../entities/modifications.entity';

import { CreateModificationCatalogDto } from './dto/create-modification-catalog.dto';
import { ModificationCatalogService } from './modification-catalog.service';

// Fábrica de datos de prueba: un tipo de catálogo completo y válido, y cada test cambia solo lo que le importa
const buildCatalog = (
  overrides: Partial<ModificationCatalog> = {},
): ModificationCatalog => ({
  id: '7',
  code: 'WHEELS_18',
  name: '18 inch wheels',
  category: 'Wheels',
  modifications: [],
  ...overrides,
});

describe('ModificationCatalogService', () => {
  let service: ModificationCatalogService;
  const mockModificationCatalogRepository = {
    existsBy: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const mockModificationsRepository = {
    count: jest.fn(),
  };

  beforeEach(async () => {
    // Cleanup mocks
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModificationCatalogService, // No está mockeado, es el servicio real que vamos a probar
        // Elementos que interactuan o usamos dentro del servicio pero no nos interesa probarlos
        {
          provide: getRepositoryToken(ModificationCatalog),
          useValue: mockModificationCatalogRepository,
        }, // Mock del repositorio de ModificationCatalog
        {
          provide: getRepositoryToken(Modifications),
          useValue: mockModificationsRepository,
        }, // Mock del repositorio de Modifications
      ],
    }).compile();

    service = module.get<ModificationCatalogService>(
      ModificationCatalogService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create the catalog item when the code is not taken', async () => {
      // ARRANGE
      const catalogInput: CreateModificationCatalogDto = {
        code: 'EXHAUST_SPORT',
        name: 'Sport exhaust',
        category: 'Exhaust',
      };
      const savedCatalog = buildCatalog({
        id: '7',
        code: 'EXHAUST_SPORT',
        name: 'Sport exhaust',
        category: 'Exhaust',
      });
      mockModificationCatalogRepository.existsBy.mockResolvedValue(false);
      // create devuelve lo que recibe, como hace TypeORM
      mockModificationCatalogRepository.create.mockImplementation(
        (data: Partial<ModificationCatalog>) => ({ ...data }),
      );
      mockModificationCatalogRepository.save.mockResolvedValue(savedCatalog);

      // ACT
      const catalog = await service.create(catalogInput);

      // ASSERT
      // 1. Revisó que el código no estuviera usado
      expect(mockModificationCatalogRepository.existsBy).toHaveBeenCalledWith({
        code: 'EXHAUST_SPORT',
      });
      // 2. Construyó y guardó el tipo con los datos del DTO
      expect(mockModificationCatalogRepository.create).toHaveBeenCalledWith(
        catalogInput,
      );
      expect(mockModificationCatalogRepository.save).toHaveBeenCalledWith({
        code: 'EXHAUST_SPORT',
        name: 'Sport exhaust',
        category: 'Exhaust',
      });
      // 3. Devolvió lo guardado
      expect(catalog).toEqual(savedCatalog);
    });

    it('should throw ConflictException when the code already exists', async () => {
      // ARRANGE
      const catalogInput: CreateModificationCatalogDto = {
        code: 'WHEELS_18',
        name: '18 inch wheels',
        category: 'Wheels',
      };
      mockModificationCatalogRepository.existsBy.mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.create(catalogInput)).rejects.toThrow(
        ConflictException,
      );
      // Y no siguió: no creó ni guardó nada
      expect(mockModificationCatalogRepository.create).not.toHaveBeenCalled();
      expect(mockModificationCatalogRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should filter by category when it is sent', async () => {
      // ARRANGE
      const mockCatalog = [buildCatalog({ id: '7' })];
      mockModificationCatalogRepository.find.mockResolvedValue(mockCatalog);

      // ACT
      const catalog = await service.findAll('Wheels');

      // ASSERT
      expect(catalog).toEqual(mockCatalog);
      expect(mockModificationCatalogRepository.find).toHaveBeenCalledWith({
        where: { category: 'Wheels' },
        order: { category: 'ASC', name: 'ASC' },
      });
    });

    it('should return the whole catalog when no category is sent', async () => {
      // ARRANGE
      mockModificationCatalogRepository.find.mockResolvedValue([]);

      // ACT
      await service.findAll();

      // ASSERT
      expect(mockModificationCatalogRepository.find).toHaveBeenCalledWith({
        where: {},
        order: { category: 'ASC', name: 'ASC' },
      });
    });
  });

  describe('findOne', () => {
    it('should return the catalog item searching the id as text', async () => {
      // ARRANGE
      const mockCatalog = buildCatalog({ id: '7' });
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(
        mockCatalog,
      );

      // ACT
      const catalog = await service.findOne(7);

      // ASSERT
      // El id llega como número y se busca como texto (bigint)
      expect(mockModificationCatalogRepository.findOneBy).toHaveBeenCalledWith({
        id: '7',
      });
      expect(catalog).toEqual(mockCatalog);
    });

    it('should throw NotFoundException when the catalog item does not exist', async () => {
      // ARRANGE
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(service.findOne(99)).rejects.toThrow(
        new NotFoundException('ModificationCatalog with id 99 not found'),
      );
      // Buscó el id que se pidió (99), no uno quemado
      expect(mockModificationCatalogRepository.findOneBy).toHaveBeenCalledWith({
        id: '99',
      });
    });
  });

  describe('update', () => {
    it('should update the catalog item when the new code is free', async () => {
      // ARRANGE
      const before = buildCatalog({ id: '7', code: 'WHEELS_18' });
      const after = buildCatalog({ id: '7', code: 'WHEELS_19' });
      // findOneBy se llama 2 veces: 1ª para validar que existe, 2ª para devolver el actualizado
      mockModificationCatalogRepository.findOneBy
        .mockResolvedValueOnce(before)
        .mockResolvedValueOnce(after);
      mockModificationCatalogRepository.existsBy.mockResolvedValue(false);

      // ACT
      const result = await service.update(7, { code: 'WHEELS_19' });

      // ASSERT
      expect(mockModificationCatalogRepository.existsBy).toHaveBeenCalledWith({
        code: 'WHEELS_19',
      });
      expect(mockModificationCatalogRepository.update).toHaveBeenCalledWith(7, {
        code: 'WHEELS_19',
      });
      expect(
        mockModificationCatalogRepository.findOneBy,
      ).toHaveBeenLastCalledWith({ id: '7' });
      expect(result).toEqual(after);
    });

    it('should not check duplicates when the code is the same as the current one', async () => {
      // ARRANGE
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(
        buildCatalog({ id: '7', code: 'WHEELS_18' }),
      );

      // ACT
      await service.update(7, { code: 'WHEELS_18', name: 'Forged wheels' });

      // ASSERT
      // Mismo código: no busca duplicados (chocaría consigo mismo), pero sí guarda los cambios
      expect(mockModificationCatalogRepository.existsBy).not.toHaveBeenCalled();
      expect(mockModificationCatalogRepository.update).toHaveBeenCalledWith(7, {
        code: 'WHEELS_18',
        name: 'Forged wheels',
      });
    });

    it('should update only the name without checking the code', async () => {
      // ARRANGE
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(
        buildCatalog({ id: '7' }),
      );

      // ACT
      await service.update(7, { name: 'Forged wheels' });

      // ASSERT
      expect(mockModificationCatalogRepository.existsBy).not.toHaveBeenCalled();
      expect(mockModificationCatalogRepository.update).toHaveBeenCalledWith(7, {
        name: 'Forged wheels',
      });
    });

    it('should not update when the DTO is empty', async () => {
      // ARRANGE
      const mockCatalog = buildCatalog({ id: '7' });
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(
        mockCatalog,
      );

      // ACT
      const result = await service.update(7, {});

      // ASSERT
      // update() con un objeto vacío haría fallar a TypeORM
      expect(mockModificationCatalogRepository.update).not.toHaveBeenCalled();
      expect(result).toEqual(mockCatalog);
    });

    it('should throw ConflictException when the new code is taken', async () => {
      // ARRANGE
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(
        buildCatalog({ id: '7', code: 'WHEELS_18' }),
      );
      mockModificationCatalogRepository.existsBy.mockResolvedValue(true);

      // ACT + ASSERT
      await expect(service.update(7, { code: 'TIRES_SPORT' })).rejects.toThrow(
        ConflictException,
      );
      expect(mockModificationCatalogRepository.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and not update when the catalog item does not exist', async () => {
      // ARRANGE
      mockModificationCatalogRepository.findOneBy.mockResolvedValue(null);

      // ACT + ASSERT
      await expect(
        service.update(99, { name: 'Forged wheels' }),
      ).rejects.toThrow(NotFoundException);
      expect(mockModificationCatalogRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete the catalog item when no modification uses it', async () => {
      // ARRANGE
      mockModificationsRepository.count.mockResolvedValue(0);
      mockModificationCatalogRepository.delete.mockResolvedValue({
        affected: 1,
      });

      // ACT
      const result = await service.remove(7);

      // ASSERT
      // Contó las modificaciones que usan ESTE tipo (id como texto)
      expect(mockModificationsRepository.count).toHaveBeenCalledWith({
        where: { modification_catalog: { id: '7' } },
      });
      expect(mockModificationCatalogRepository.delete).toHaveBeenCalledWith(7);
      expect(result).toEqual({ id: 7 });
    });

    it('should throw ConflictException and not delete when a modification uses it', async () => {
      // ARRANGE
      mockModificationsRepository.count.mockResolvedValue(3);

      // ACT + ASSERT
      await expect(service.remove(7)).rejects.toThrow(ConflictException);
      expect(mockModificationCatalogRepository.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when nothing was deleted', async () => {
      // ARRANGE
      mockModificationsRepository.count.mockResolvedValue(0);
      mockModificationCatalogRepository.delete.mockResolvedValue({
        affected: 0,
      });

      // ACT + ASSERT
      await expect(service.remove(99)).rejects.toThrow(
        new NotFoundException('ModificationCatalog with id 99 not found'),
      );
    });
  });
});

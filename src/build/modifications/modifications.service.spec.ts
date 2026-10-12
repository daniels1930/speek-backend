import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Modifications } from '../../entities/modifications.entity';
import { Product } from '../../entities/product.entity';
import { Question } from '../../entities/question.entity';
import { CarService } from '../../vehicles/car/car.service';
import { ModificationCatalogService } from '../modification-catalog/modification-catalog.service';

import { ModificationsService } from './modifications.service';

describe('ModificationsService', () => {
  let service: ModificationsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModificationsService,
        { provide: getRepositoryToken(Modifications), useValue: {} },
        { provide: getRepositoryToken(Product), useValue: {} },
        { provide: getRepositoryToken(Question), useValue: {} },
        { provide: CarService, useValue: {} },
        { provide: ModificationCatalogService, useValue: {} },
      ],
    }).compile();

    service = module.get<ModificationsService>(ModificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

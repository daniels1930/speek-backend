import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ModificationCatalog } from '../../entities/modificationcatalog.entity';
import { Modifications } from '../../entities/modifications.entity';

import { ModificationCatalogService } from './modification-catalog.service';

describe('ModificationCatalogService', () => {
  let service: ModificationCatalogService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModificationCatalogService,
        { provide: getRepositoryToken(ModificationCatalog), useValue: {} },
        { provide: getRepositoryToken(Modifications), useValue: {} },
      ],
    }).compile();

    service = module.get<ModificationCatalogService>(
      ModificationCatalogService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

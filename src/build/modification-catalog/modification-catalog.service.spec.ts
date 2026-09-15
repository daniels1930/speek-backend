import { Test, TestingModule } from '@nestjs/testing';
import { ModificationCatalogService } from './modification-catalog.service';

describe('ModificationCatalogService', () => {
  let service: ModificationCatalogService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ModificationCatalogService],
    }).compile();

    service = module.get<ModificationCatalogService>(ModificationCatalogService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

import { Test, TestingModule } from '@nestjs/testing';
import { ModificationCatalogController } from './modification-catalog.controller';
import { ModificationCatalogService } from './modification-catalog.service';

describe('ModificationCatalogController', () => {
  let controller: ModificationCatalogController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ModificationCatalogController],
      providers: [ModificationCatalogService],
    }).compile();

    controller = module.get<ModificationCatalogController>(ModificationCatalogController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

import { Test, TestingModule } from '@nestjs/testing';

import { ModificationPhotosController } from './modification-photos.controller';
import { ModificationPhotosService } from './modification-photos.service';

describe('ModificationPhotosController', () => {
  let controller: ModificationPhotosController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ModificationPhotosController],
      providers: [{ provide: ModificationPhotosService, useValue: {} }],
    }).compile();

    controller = module.get<ModificationPhotosController>(
      ModificationPhotosController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

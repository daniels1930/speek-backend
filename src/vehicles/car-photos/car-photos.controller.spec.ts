import { Test, TestingModule } from '@nestjs/testing';

import { CarPhotosController } from './car-photos.controller';
import { CarPhotosService } from './car-photos.service';

describe('CarPhotosController', () => {
  let controller: CarPhotosController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CarPhotosController],
      providers: [{ provide: CarPhotosService, useValue: {} }],
    }).compile();

    controller = module.get<CarPhotosController>(CarPhotosController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

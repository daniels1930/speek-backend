import { Test, TestingModule } from '@nestjs/testing';

import { SavedCarsController } from './saved-cars.controller';
import { SavedCarsService } from './saved-cars.service';

describe('SavedCarsController', () => {
  let controller: SavedCarsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SavedCarsController],
      providers: [{ provide: SavedCarsService, useValue: {} }],
    }).compile();

    controller = module.get<SavedCarsController>(SavedCarsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

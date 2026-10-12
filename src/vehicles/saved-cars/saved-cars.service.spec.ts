import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { SavedCars } from '../../entities/savedcars.entity';
import { User } from '../../entities/user.entity';
import { CarService } from '../car/car.service';

import { SavedCarsService } from './saved-cars.service';

describe('SavedCarsService', () => {
  let service: SavedCarsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SavedCarsService,
        { provide: getRepositoryToken(SavedCars), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: CarService, useValue: {} },
      ],
    }).compile();

    service = module.get<SavedCarsService>(SavedCarsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

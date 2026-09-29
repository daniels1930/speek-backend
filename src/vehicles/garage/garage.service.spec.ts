import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Garage } from '../../entities/garage.entity';
import { User } from '../../entities/user.entity';
import { Car } from '../../entities/car.entity';

import { GarageService } from './garage.service';

describe('GarageService', () => {
  let service: GarageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GarageService,
        { provide: getRepositoryToken(Garage), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(Car), useValue: {} },
      ],
    }).compile();

    service = module.get<GarageService>(GarageService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

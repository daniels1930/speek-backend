import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { CarPhotos } from '../../entities/carphotos.entity';
import { CarService } from '../car/car.service';

import { CarPhotosService } from './car-photos.service';

describe('CarPhotosService', () => {
  let service: CarPhotosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CarPhotosService,
        { provide: getRepositoryToken(CarPhotos), useValue: {} },
        { provide: CarService, useValue: {} },
      ],
    }).compile();

    service = module.get<CarPhotosService>(CarPhotosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

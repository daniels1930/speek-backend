import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { Car } from '../../entities/car.entity';
import { User } from '../../entities/user.entity';
import { Question } from '../../entities/question.entity';
import { Post } from '../../entities/post.entity';
import { GarageService } from '../garage/garage.service';
import { DataSource } from 'typeorm';

import { CarService } from './car.service';

describe('CarService', () => {
  let service: CarService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CarService,
        { provide: getRepositoryToken(Car), useValue: {} },
        { provide: getRepositoryToken(User), useValue: {} },
        { provide: getRepositoryToken(Question), useValue: {} },
        { provide: getRepositoryToken(Post), useValue: {} },
        { provide: GarageService, useValue: {} },
        { provide: DataSource, useValue: {} },
      ],
    }).compile();

    service = module.get<CarService>(CarService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

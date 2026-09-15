import { Test, TestingModule } from '@nestjs/testing';
import { CarPhotosService } from './car-photos.service';

describe('CarPhotosService', () => {
  let service: CarPhotosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CarPhotosService],
    }).compile();

    service = module.get<CarPhotosService>(CarPhotosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

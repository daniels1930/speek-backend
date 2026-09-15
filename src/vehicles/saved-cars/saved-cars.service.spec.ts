import { Test, TestingModule } from '@nestjs/testing';
import { SavedCarsService } from './saved-cars.service';

describe('SavedCarsService', () => {
  let service: SavedCarsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SavedCarsService],
    }).compile();

    service = module.get<SavedCarsService>(SavedCarsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

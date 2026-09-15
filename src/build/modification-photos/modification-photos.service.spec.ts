import { Test, TestingModule } from '@nestjs/testing';
import { ModificationPhotosService } from './modification-photos.service';

describe('ModificationPhotosService', () => {
  let service: ModificationPhotosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ModificationPhotosService],
    }).compile();

    service = module.get<ModificationPhotosService>(ModificationPhotosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

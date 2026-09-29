import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { ModificationPhotos } from '../../entities/modificationphotos.entity';
import { ModificationsService } from '../modifications/modifications.service';

import { ModificationPhotosService } from './modification-photos.service';

describe('ModificationPhotosService', () => {
  let service: ModificationPhotosService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ModificationPhotosService,
        { provide: getRepositoryToken(ModificationPhotos), useValue: {} },
        { provide: ModificationsService, useValue: {} },
      ],
    }).compile();

    service = module.get<ModificationPhotosService>(ModificationPhotosService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});

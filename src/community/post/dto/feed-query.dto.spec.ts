// @Type necesita reflect-metadata; en la app lo carga Nest, aquí se carga a mano
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { FeedQueryDto } from './feed-query.dto';

// Los query params llegan como texto: se transforman igual que lo hace el ValidationPipe
const toDto = (query: Record<string, string>) => plainToInstance(FeedQueryDto, query);

describe('FeedQueryDto', () => {
  it('should use page 1 and limit 10 when nothing is sent', async () => {
    // ARRANGE / ACT
    const dto = toDto({});
    const errors = await validate(dto);

    // ASSERT
    expect(errors).toHaveLength(0);
    expect(dto).toMatchObject({ page: 1, limit: 10 });
  });

  it('should turn the query text into numbers', async () => {
    // ARRANGE / ACT
    const dto = toDto({ page: '3', limit: '20' });
    const errors = await validate(dto);

    // ASSERT
    expect(errors).toHaveLength(0);
    expect(dto).toMatchObject({ page: 3, limit: 20 });
  });

  it('should reject a page below 1', async () => {
    // ARRANGE / ACT
    const errors = await validate(toDto({ page: '0' }));

    // ASSERT
    expect(errors[0].constraints).toEqual({ min: 'Page must be at least 1' });
  });

  it('should reject a limit above 50', async () => {
    // ARRANGE / ACT
    const errors = await validate(toDto({ limit: '100' }));

    // ASSERT
    expect(errors[0].constraints).toEqual({ max: 'Limit cannot exceed 50' });
  });

  it('should reject a page that is not a number', async () => {
    // ARRANGE / ACT
    const errors = await validate(toDto({ page: 'abc' }));

    // ASSERT
    expect(errors[0].constraints).toHaveProperty('isInt', 'Page must be an integer');
  });
});

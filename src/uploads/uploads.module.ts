import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Uploads } from '../entities/uploads.entity';

import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

@Module({
  imports: [TypeOrmModule.forFeature([Uploads])],
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class UploadsModule {}

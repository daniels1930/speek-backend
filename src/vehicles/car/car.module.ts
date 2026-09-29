import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Car } from '../../entities/car.entity';
import { Post } from '../../entities/post.entity';
import { Question } from '../../entities/question.entity';
import { User } from '../../entities/user.entity';
import { GarageModule } from '../garage/garage.module';

import { CarService } from './car.service';
import { CarController } from './car.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Car, User, Question, Post]),
    GarageModule,
  ],
  controllers: [CarController],
  providers: [CarService],
  exports: [CarService],
})
export class CarModule {}

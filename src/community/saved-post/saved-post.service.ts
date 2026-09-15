import { Injectable } from '@nestjs/common';
import { CreateSavedPostDto } from './dto/create-saved-post.dto';
import { UpdateSavedPostDto } from './dto/update-saved-post.dto';

@Injectable()
export class SavedPostService {
  create(createSavedPostDto: CreateSavedPostDto) {
    return 'This action adds a new savedPost';
  }

  findAll() {
    return `This action returns all savedPost`;
  }

  findOne(id: number) {
    return `This action returns a #${id} savedPost`;
  }

  update(id: number, updateSavedPostDto: UpdateSavedPostDto) {
    return `This action updates a #${id} savedPost`;
  }

  remove(id: number) {
    return `This action removes a #${id} savedPost`;
  }
}

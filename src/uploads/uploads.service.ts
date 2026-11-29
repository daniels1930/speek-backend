import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Uploads } from '../entities/uploads.entity';
import { User } from '../entities/user.entity';

// Lo que deja multer en memoria al recibir el archivo (solo los campos que usamos)
export interface UploadedImage {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class UploadsService {
  constructor(
    @InjectRepository(Uploads)
    private readonly uploadsRepository: Repository<Uploads>,
  ) {}

  // Guarda la imagen y devuelve su id
  async create(file: UploadedImage, user: User): Promise<Uploads> {
    const upload = this.uploadsRepository.create({
      user_id: String(user.id),
      mime_type: file.mimetype,
      size: file.size,
      data: file.buffer,
    });
    const saved = await this.uploadsRepository.save(upload);
    return saved;
  }

  // Trae la imagen con sus bytes para mostrarla
  async findOne(id: string): Promise<Uploads> {
    const upload = await this.uploadsRepository
      .createQueryBuilder('upload')
      .addSelect('upload.data')
      .where('upload.id = :id', { id })
      .getOne();
    if (!upload) {
      throw new NotFoundException('Image not found');
    }
    return upload;
  }
}

import {
  BadRequestException,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { Public } from '../auth/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';

import { UploadsService, type UploadedImage } from './uploads.service';

// Mismo límite del diseño: JPG o PNG (y WebP) hasta 10 MB
const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@ApiTags('Uploads')
@Controller('uploads')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  // Recibe la imagen en el campo "file" (multipart/form-data) y devuelve la URL para guardarla en photo
  @ApiOperation({ summary: 'Upload an image (JPG, PNG or WebP, up to 10 MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_SIZE },
      fileFilter: (_req, file, callback) => {
        if (!ALLOWED_TYPES.includes(file.mimetype)) {
          callback(
            new BadRequestException('The image must be JPG, PNG or WebP'),
            false,
          );
          return;
        }
        callback(null, true);
      },
    }),
  )
  async create(
    @UploadedFile() file: UploadedImage | undefined,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new BadRequestException('The image is required');
    }
    const upload = await this.uploadsService.create(file, req.user!);

    // En Railway la app va detrás de un proxy: el protocolo real viene en x-forwarded-proto
    const forwarded = req.headers['x-forwarded-proto'];
    const protocol =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0] ??
      req.protocol;
    const url = `${protocol}://${req.get('host')}/uploads/${upload.id}`;

    return { id: upload.id, url };
  }

  // Muestra la imagen (público: se usa directo en <img src>)
  @ApiOperation({ summary: 'Get an uploaded image' })
  @Get(':id')
  @Public()
  async findOne(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const upload = await this.uploadsService.findOne(id);
    res.set({
      'Content-Type': upload.mime_type,
      'Content-Length': String(upload.data.length),
      // La imagen nunca cambia: el navegador la puede guardar en caché
      'Cache-Control': 'public, max-age=31536000, immutable',
    });
    res.send(upload.data);
  }
}

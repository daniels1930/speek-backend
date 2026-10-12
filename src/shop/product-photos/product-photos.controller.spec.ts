import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';

import { ProductPhotosController } from './product-photos.controller';
import { ProductPhotosService } from './product-photos.service';

// Pruebas unitarias de ProductPhotosController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('ProductPhotosController', () => {
  let controller: ProductPhotosController;
  const photosService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };



  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductPhotosController],
      providers: [{ provide: ProductPhotosService, useValue: photosService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(ProductPhotosController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create delega en el service', () => {
    const dto = { product_id: '1', photo_url: 'http://a.com/x.jpg' };
    controller.create(dto);
    expect(photosService.create).toHaveBeenCalledWith(dto);
  });

  it('findAll sin product_id lista todas las fotos', () => {
    controller.findAll();
    expect(photosService.findAll).toHaveBeenCalledWith(undefined);
  });

  it('findAll con product_id filtra por producto', () => {
    controller.findAll('4');
    expect(photosService.findAll).toHaveBeenCalledWith('4');
  });

  it('findOne pasa el id', () => {
    controller.findOne('2');
    expect(photosService.findOne).toHaveBeenCalledWith('2');
  });

  it('update pasa el id y el DTO', () => {
    controller.update('2', { photo_url: 'http://a.com/y.jpg' });
    expect(photosService.update).toHaveBeenCalledWith('2', { photo_url: 'http://a.com/y.jpg' });
  });

  it('remove pasa el id', () => {
    controller.remove('2');
    expect(photosService.remove).toHaveBeenCalledWith('2');
  });
});

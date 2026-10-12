import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { CarPhotosController } from './car-photos.controller';
import { CarPhotosService } from './car-photos.service';

// Pruebas unitarias de CarPhotosController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('CarPhotosController', () => {
  let controller: CarPhotosController;
  const carPhotosService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByCar: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  // petición falsa: el usuario autenticado viene del token (req.user)
  const req = { user: { id: '2' } } as unknown as AuthenticatedRequest;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CarPhotosController],
      providers: [{ provide: CarPhotosService, useValue: carPhotosService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(CarPhotosController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create pasa el DTO y el usuario del token', () => {
    const dto = { carId: 5, photo_url: 'http://a.com/x.jpg' };
    controller.create(dto, req);
    expect(carPhotosService.create).toHaveBeenCalledWith(dto, req.user);
  });

  it('findAll lista las fotos', () => {
    controller.findAll();
    expect(carPhotosService.findAll).toHaveBeenCalled();
  });

  it('findByCar pasa el id del vehículo', () => {
    controller.findByCar(5);
    expect(carPhotosService.findByCar).toHaveBeenCalledWith(5);
  });

  it('findOne pasa el id', () => {
    controller.findOne(9);
    expect(carPhotosService.findOne).toHaveBeenCalledWith(9);
  });

  it('update pasa el id, el DTO y el usuario', () => {
    controller.update(9, { photo_url: 'http://a.com/y.jpg' }, req);
    expect(carPhotosService.update).toHaveBeenCalledWith(9, { photo_url: 'http://a.com/y.jpg' }, req.user);
  });

  it('remove pasa el id y el usuario', () => {
    controller.remove(9, req);
    expect(carPhotosService.remove).toHaveBeenCalledWith(9, req.user);
  });
});

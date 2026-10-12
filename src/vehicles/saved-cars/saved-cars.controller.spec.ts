import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { SavedCarsContext } from '../../entities/savedcars.entity';

import { SavedCarsController } from './saved-cars.controller';
import { SavedCarsService } from './saved-cars.service';

// Pruebas unitarias de SavedCarsController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('SavedCarsController', () => {
  let controller: SavedCarsController;
  const savedCarsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByUser: jest.fn(),
    findByCar: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };
  // petición falsa: el usuario autenticado viene del token (req.user)
  const req = { user: { id: '2' } } as unknown as AuthenticatedRequest;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SavedCarsController],
      providers: [{ provide: SavedCarsService, useValue: savedCarsService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(SavedCarsController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create pasa el DTO y el usuario del token', () => {
    controller.create({ carId: 5 }, req);
    expect(savedCarsService.create).toHaveBeenCalledWith({ carId: 5 }, req.user);
  });

  it('findAll lista todos los guardados (solo panel de administración)', () => {
    controller.findAll();
    expect(savedCarsService.findAll).toHaveBeenCalled();
  });

  it('findMine usa el id del token y la lista indicada', () => {
    controller.findMine(req, 'favorite' as SavedCarsContext);
    expect(savedCarsService.findByUser).toHaveBeenCalledWith('2', 'favorite');
  });

  it('findMine sin lista trae todas', () => {
    controller.findMine(req);
    expect(savedCarsService.findByUser).toHaveBeenCalledWith('2', undefined);
  });

  it('findByUser convierte el id de la ruta a texto', () => {
    controller.findByUser(7, 'dream_garage' as SavedCarsContext);
    expect(savedCarsService.findByUser).toHaveBeenCalledWith('7', 'dream_garage');
  });

  it('findByCar pasa el id del vehículo y la lista', () => {
    controller.findByCar(5, 'following' as SavedCarsContext);
    expect(savedCarsService.findByCar).toHaveBeenCalledWith(5, 'following');
  });

  it('findOne pasa el id', () => {
    controller.findOne(4);
    expect(savedCarsService.findOne).toHaveBeenCalledWith(4);
  });

  it('remove pasa el id y el usuario', () => {
    controller.remove(4, req);
    expect(savedCarsService.remove).toHaveBeenCalledWith(4, req.user);
  });
});

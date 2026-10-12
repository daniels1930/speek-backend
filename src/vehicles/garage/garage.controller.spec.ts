import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { GarageController } from './garage.controller';
import { GarageService } from './garage.service';

// Pruebas unitarias de GarageController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('GarageController', () => {
  let controller: GarageController;
  const garageService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findByUser: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };
  // petición falsa: el usuario autenticado viene del token (req.user)
  const req = { user: { id: '2' } } as unknown as AuthenticatedRequest;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GarageController],
      providers: [{ provide: GarageService, useValue: garageService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(GarageController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create crea el garage del usuario del token', () => {
    controller.create(req);
    expect(garageService.create).toHaveBeenCalledWith('2');
  });

  it('findAll lista los garages', () => {
    controller.findAll();
    expect(garageService.findAll).toHaveBeenCalled();
  });

  it('findByUser convierte el id de la ruta a texto', () => {
    controller.findByUser(3);
    expect(garageService.findByUser).toHaveBeenCalledWith('3');
  });

  it('findOne pasa el id numérico', () => {
    controller.findOne(3);
    expect(garageService.findOne).toHaveBeenCalledWith(3);
  });

  it('remove pasa el id y el usuario actual', () => {
    controller.remove(3, req);
    expect(garageService.remove).toHaveBeenCalledWith(3, req.user);
  });
});

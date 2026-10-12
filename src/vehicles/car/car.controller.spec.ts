import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { CarType } from '../../entities/car.entity';

import { CarController } from './car.controller';
import { CarService } from './car.service';
import { CreateCarDto } from './dto/create-car.dto';

// Pruebas unitarias de CarController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('CarController', () => {
  let controller: CarController;
  const carService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findWithFilters: jest.fn(),
    findFeatured: jest.fn(),
    findPopularBuilds: jest.fn(),
    search: jest.fn(),
    findByUser: jest.fn(),
    getShareLink: jest.fn(),
    findOne: jest.fn(),
    setPrincipal: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  // petición falsa: el usuario autenticado viene del token (req.user)
  const req = { user: { id: '2' } } as unknown as AuthenticatedRequest;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CarController],
      providers: [{ provide: CarService, useValue: carService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(CarController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create pasa el DTO y el usuario del token', () => {
    const dto = { name: 'Mi carro' } as CreateCarDto;
    controller.create(dto, req);
    expect(carService.create).toHaveBeenCalledWith(dto, req.user);
  });

  it('findAll lista los vehículos', () => {
    controller.findAll();
    expect(carService.findAll).toHaveBeenCalled();
  });

  it('findWithFilters arma el objeto de filtros', () => {
    controller.findWithFilters(CarType.Moto, 'yamaha', '370z');
    expect(carService.findWithFilters).toHaveBeenCalledWith({ type: CarType.Moto, brand: 'yamaha', text: '370z' });
  });

  it('findFeatured pasa el tipo y el límite', () => {
    controller.findFeatured(CarType.Carro, 4);
    expect(carService.findFeatured).toHaveBeenCalledWith(CarType.Carro, 4);
  });

  it('findPopularBuilds pasa el límite', () => {
    controller.findPopularBuilds(3);
    expect(carService.findPopularBuilds).toHaveBeenCalledWith(3);
  });

  it('search pasa el texto buscado', () => {
    controller.search('nissan');
    expect(carService.search).toHaveBeenCalledWith('nissan');
  });

  it('findByUser convierte el id de la ruta a texto', () => {
    controller.findByUser(2);
    expect(carService.findByUser).toHaveBeenCalledWith('2');
  });

  it('share devuelve el enlace para compartir', () => {
    controller.share(5);
    expect(carService.getShareLink).toHaveBeenCalledWith(5);
  });

  it('findOne pasa el id', () => {
    controller.findOne(5);
    expect(carService.findOne).toHaveBeenCalledWith(5);
  });

  it('setPrincipal pasa el id y el usuario', () => {
    controller.setPrincipal(5, req);
    expect(carService.setPrincipal).toHaveBeenCalledWith(5, req.user);
  });

  it('update pasa el id, el DTO y el usuario', () => {
    controller.update(5, { name: 'Nuevo' }, req);
    expect(carService.update).toHaveBeenCalledWith(5, { name: 'Nuevo' }, req.user);
  });

  it('remove pasa el id y el usuario', () => {
    controller.remove(5, req);
    expect(carService.remove).toHaveBeenCalledWith(5, req.user);
  });
});

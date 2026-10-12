import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';

import { OrderItemsController } from './order-items.controller';
import { OrderItemsService } from './order-items.service';

// Pruebas unitarias de OrderItemsController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('OrderItemsController', () => {
  let controller: OrderItemsController;
  const itemsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };



  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderItemsController],
      providers: [{ provide: OrderItemsService, useValue: itemsService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(OrderItemsController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create delega en el service', () => {
    const dto = { order_id: '1', product_id: '2', quantity: 3 };
    controller.create(dto);
    expect(itemsService.create).toHaveBeenCalledWith(dto);
  });

  it('findAll sin order_id lista todos los ítems', () => {
    controller.findAll();
    expect(itemsService.findAll).toHaveBeenCalledWith(undefined);
  });

  it('findAll con order_id filtra por orden', () => {
    controller.findAll('4');
    expect(itemsService.findAll).toHaveBeenCalledWith('4');
  });

  it('findOne pasa el id', () => {
    controller.findOne('6');
    expect(itemsService.findOne).toHaveBeenCalledWith('6');
  });

  it('update pasa el id y el DTO', () => {
    controller.update('6', { quantity: 5 });
    expect(itemsService.update).toHaveBeenCalledWith('6', { quantity: 5 });
  });

  it('remove pasa el id', () => {
    controller.remove('6');
    expect(itemsService.remove).toHaveBeenCalledWith('6');
  });
});


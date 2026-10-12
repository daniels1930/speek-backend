import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';
import { OrderStatus } from '../../entities/orders.entity';

import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';

// Pruebas unitarias de OrdersController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('OrdersController', () => {
  let controller: OrdersController;
  const ordersService = {
    create: jest.fn(),
    preview: jest.fn(),
    findByUser: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  // petición falsa: el usuario autenticado viene del token (req.user)
  const req = { user: { id: '2' } } as unknown as AuthenticatedRequest;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [{ provide: OrdersService, useValue: ordersService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(OrdersController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create toma el usuario del token (compra MI carrito)', () => {
    controller.create({ user_id: '99' } as unknown as CreateOrderDto, req);
    expect(ordersService.create).toHaveBeenCalledWith({ user_id: '2' });
  });

  it('preview usa el usuario del token', () => {
    controller.preview(req);
    expect(ordersService.preview).toHaveBeenCalledWith('2');
  });

  it('findMine lista las órdenes del usuario del token', () => {
    controller.findMine(req);
    expect(ordersService.findByUser).toHaveBeenCalledWith('2');
  });

  it('findOne pasa el id y el usuario actual (para validar que sea el comprador o el admin)', () => {
    controller.findOne('8', req);
    expect(ordersService.findOne).toHaveBeenCalledWith('8', req.user);
  });

  it('update pasa el id y el nuevo estado', () => {
    controller.update('8', { status: 'completed' as OrderStatus });
    expect(ordersService.update).toHaveBeenCalledWith('8', { status: 'completed' });
  });

  it('remove pasa el id', () => {
    controller.remove('8');
    expect(ordersService.remove).toHaveBeenCalledWith('8');
  });
});

import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';
import type { AuthenticatedRequest } from '../../auth/interfaces/authenticated-request.interface';

import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CreateCartDto } from './dto/create-cart.dto';

// Pruebas unitarias de CartController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.

describe('CartController', () => {
  let controller: CartController;
  const cartService = {
    create: jest.fn(),
    findByUser: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  // petición falsa: el usuario autenticado viene del token (req.user)
  const req = { user: { id: '2' } } as unknown as AuthenticatedRequest;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CartController],
      providers: [{ provide: CartService, useValue: cartService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(CartController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create toma el usuario del token y no del body', () => {
    // aunque el cliente mande otro user_id en el body, se reemplaza por req.user.id
    const dto = { product_id: '5', quantity: 2, user_id: '99' } as unknown as CreateCartDto;
    controller.create(dto, req);
    expect(cartService.create).toHaveBeenCalledWith({ product_id: '5', quantity: 2, user_id: '2' });
  });

  it('findMine pide el carrito del usuario del token', () => {
    controller.findMine(req);
    expect(cartService.findByUser).toHaveBeenCalledWith('2');
  });

  it('update pasa el id, el DTO y el usuario actual', () => {
    controller.update('7', { quantity: 3 }, req);
    expect(cartService.update).toHaveBeenCalledWith('7', { quantity: 3 }, req.user);
  });

  it('remove pasa el id y el usuario actual', () => {
    controller.remove('7', req);
    expect(cartService.remove).toHaveBeenCalledWith('7', req.user);
  });
});

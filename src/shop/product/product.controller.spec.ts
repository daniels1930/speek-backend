import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';

import { ProductController } from './product.controller';
import { ProductService } from './product.service';

// Pruebas unitarias de ProductController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('ProductController', () => {
  let controller: ProductController;
  const productService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };



  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [{ provide: ProductService, useValue: productService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(ProductController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create delega en el service con el DTO', () => {
    const dto = { name: 'Turbo', price: '100' };
    controller.create(dto);
    expect(productService.create).toHaveBeenCalledWith(dto);
  });

  it('findAll pasa los filtros del query string', () => {
    const filtros = { search: 'turbo', order: 'desc' };
    controller.findAll(filtros);
    expect(productService.findAll).toHaveBeenCalledWith(filtros);
  });

  it('findOne pasa el id', () => {
    controller.findOne('3');
    expect(productService.findOne).toHaveBeenCalledWith('3');
  });

  it('update pasa el id y el DTO', () => {
    controller.update('3', { name: 'Nuevo' });
    expect(productService.update).toHaveBeenCalledWith('3', { name: 'Nuevo' });
  });

  it('remove pasa el id', () => {
    controller.remove('3');
    expect(productService.remove).toHaveBeenCalledWith('3');
  });
});


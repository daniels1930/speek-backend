import { Test, TestingModule } from '@nestjs/testing';

import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../auth/guards/permissions.guard';

import { ProductCategoryController } from './product-category.controller';
import { ProductCategoryService } from './product-category.service';

// Pruebas unitarias de ProductCategoryController.
// Un controller solo recibe la petición y delega en el service, así que aquí se comprueba que
// llame al método correcto con los argumentos correctos. El service y los guards son falsos:
// la autorización (token y permisos) se prueba aparte, en Postman.
describe('ProductCategoryController', () => {
  let controller: ProductCategoryController;
  const categoryService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };



  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductCategoryController],
      providers: [{ provide: ProductCategoryService, useValue: categoryService }],
    })
      // los guards se reemplazan por unos que siempre dejan pasar
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(ProductCategoryController);
  });

  it('debería estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create delega en el service', () => {
    controller.create({ name: 'Motor' });
    expect(categoryService.create).toHaveBeenCalledWith({ name: 'Motor' });
  });

  it('findAll lista las categorías', () => {
    controller.findAll();
    expect(categoryService.findAll).toHaveBeenCalled();
  });

  it('findOne pasa el id', () => {
    controller.findOne('2');
    expect(categoryService.findOne).toHaveBeenCalledWith('2');
  });

  it('update pasa el id y el DTO', () => {
    controller.update('2', { name: 'Frenos' });
    expect(categoryService.update).toHaveBeenCalledWith('2', { name: 'Frenos' });
  });

  it('remove pasa el id', () => {
    controller.remove('2');
    expect(categoryService.remove).toHaveBeenCalledWith('2');
  });
});

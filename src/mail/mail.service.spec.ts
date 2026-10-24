import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { MailService } from './mail.service';

const RESET_LINK = 'https://speek.app/reset-password?token=abc123';

describe('MailService', () => {
  let service: MailService;
  let fetchSpy: jest.SpyInstance;
  const mockConfigService = {
    get: jest.fn(),
  };

  // Variables de entorno simuladas: cada prueba puede quitar o cambiar alguna
  const mockEnv = (overrides: Record<string, string | undefined> = {}) => {
    const env: Record<string, string | undefined> = {
      BREVO_API_KEY: 'test-api-key',
      MAIL_FROM_EMAIL: 'supercoderosos@mail.com',
      MAIL_FROM_NAME: 'Supercoderosos',
      ...overrides,
    };
    mockConfigService.get.mockImplementation((key: string) => env[key]);
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    // fetch se mockea: las pruebas nunca llaman a Brevo de verdad
    fetchSpy = jest.spyOn(global, 'fetch');
    // se silencian los logs para no ensuciar la salida de las pruebas
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MailService, // servicio real que vamos a probar
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<MailService>(MailService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendPasswordResetEmail', () => {
    it('should send the reset link through the Brevo API', async () => {
      // ARRANGE
      mockEnv();
      fetchSpy.mockResolvedValue(new Response('{}', { status: 201 }));

      // ACT
      const result = await service.sendPasswordResetEmail('juan@mail.com', RESET_LINK);

      // ASSERT
      // 1. Llamó a la API de Brevo con la API key en el header
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.brevo.com/v3/smtp/email',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'api-key': 'test-api-key' }) as unknown,
        }),
      );
      // 2. El cuerpo lleva remitente, destinatario y el link
      const [, options] = fetchSpy.mock.calls[0] as [string, RequestInit];
      const body = JSON.parse(options.body as string) as {
        sender: { name: string; email: string };
        to: { email: string }[];
        htmlContent: string;
      };
      expect(body.sender).toEqual({ name: 'Supercoderosos', email: 'supercoderosos@mail.com' });
      expect(body.to).toEqual([{ email: 'juan@mail.com' }]);
      expect(body.htmlContent).toContain(RESET_LINK);
      // 3. Avisa que sí se envió
      expect(result).toBe(true);
    });

    it('should not call Brevo when the API key is missing', async () => {
      // ARRANGE
      mockEnv({ BREVO_API_KEY: undefined });

      // ACT
      const result = await service.sendPasswordResetEmail('juan@mail.com', RESET_LINK);

      // ASSERT
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });

    it('should not call Brevo when the sender email is missing', async () => {
      // ARRANGE
      mockEnv({ MAIL_FROM_EMAIL: undefined });

      // ACT
      const result = await service.sendPasswordResetEmail('juan@mail.com', RESET_LINK);

      // ASSERT
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });

    it('should return false when Brevo responds with an error', async () => {
      // ARRANGE
      mockEnv();
      fetchSpy.mockResolvedValue(new Response('{"message":"Key not found"}', { status: 401 }));

      // ACT
      const result = await service.sendPasswordResetEmail('juan@mail.com', RESET_LINK);

      // ASSERT
      expect(result).toBe(false);
    });

    it('should return false when Brevo cannot be reached', async () => {
      // ARRANGE
      mockEnv();
      fetchSpy.mockRejectedValue(new Error('getaddrinfo ENOTFOUND api.brevo.com'));

      // ACT
      const result = await service.sendPasswordResetEmail('juan@mail.com', RESET_LINK);

      // ASSERT
      expect(result).toBe(false);
    });
  });
});

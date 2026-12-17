import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    login: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('login', () => {
    it('deve autenticar o funcionário e devolver o resultado do serviço', async () => {
      const loginDto = {
        email: 'nelson@lavandariapro.pt',
        password: 'Password123!',
      };

      const expectedResult = {
        access_token: 'jwt-token-123',
        employee: {
          id: 1,
          name: 'Nelson Geovetty',
          email: 'nelson@lavandariapro.pt',
          role: 'ADMIN',
        },
      };

      mockAuthService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResult);
      expect(mockAuthService.login).toHaveBeenCalledWith(loginDto);
      expect(mockAuthService.login).toHaveBeenCalledTimes(1);
    });

    it('deve propagar erros do serviço de autenticação', async () => {
      const loginDto = {
        email: 'nelson@lavandariapro.pt',
        password: 'password-errada',
      };

      mockAuthService.login.mockRejectedValue(
        new Error('Credenciais inválidas.'),
      );

      await expect(controller.login(loginDto)).rejects.toThrow(
        'Credenciais inválidas.',
      );
    });
  });

  describe('getProfile', () => {
    it('deve devolver os dados do utilizador autenticado', () => {
      const request = {
        user: {
          id: 1,
          email: 'nelson@lavandariapro.pt',
          role: 'ADMIN',
        },
      } as any;

      const result = controller.getProfile(request);

      expect(result).toEqual(request.user);
    });
  });
});
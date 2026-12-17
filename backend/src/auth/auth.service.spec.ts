import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

vi.mock('bcryptjs', () => ({
  compare: vi.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;

  const mockPrismaService = {
    employee: {
      findUnique: vi.fn(),
    },
  };

  const mockJwtService = {
    signAsync: vi.fn(),
  };

  const mockEmployee = {
    id: 1,
    name: 'Nelson Geovetty',
    email: 'nelson@lavandariapro.pt',
    password: 'hashedPassword',
    role: 'ADMIN',
    active: true,
  };

  const loginData = {
    email: 'nelson@lavandariapro.pt',
    password: 'Password123!',
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('validateEmployee', () => {
    it('deve validar um funcionário com credenciais corretas', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      vi.mocked(bcrypt.compare).mockImplementation(async () => true);

      const result = await service.validateEmployee(loginData);

      expect(result).toEqual({
        id: 1,
        name: 'Nelson Geovetty',
        email: 'nelson@lavandariapro.pt',
        role: 'ADMIN',
      });

      expect(mockPrismaService.employee.findUnique).toHaveBeenCalledWith({
        where: {
          email: loginData.email,
        },
      });

      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginData.password,
        mockEmployee.password,
      );

      expect(result).not.toHaveProperty('password');
    });

    it('deve rejeitar um email que não existe', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(
        service.validateEmployee(loginData),
      ).rejects.toThrow(UnauthorizedException);

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('deve rejeitar um funcionário inativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        active: false,
      });

      await expect(
        service.validateEmployee(loginData),
      ).rejects.toThrow(UnauthorizedException);

      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('deve rejeitar uma password incorreta', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      vi.mocked(bcrypt.compare).mockImplementation(async () => false);

      await expect(
        service.validateEmployee(loginData),
      ).rejects.toThrow(UnauthorizedException);

      expect(bcrypt.compare).toHaveBeenCalledWith(
        loginData.password,
        mockEmployee.password,
      );
    });
  });

  describe('login', () => {
    it('deve autenticar o funcionário e devolver um token JWT', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      vi.mocked(bcrypt.compare).mockImplementation(async () => true);
      mockJwtService.signAsync.mockResolvedValue('jwt-token-123');

      const result = await service.login(loginData);

      expect(result).toEqual({
        access_token: 'jwt-token-123',
        employee: {
          id: 1,
          name: 'Nelson Geovetty',
          email: 'nelson@lavandariapro.pt',
          role: 'ADMIN',
        },
      });

      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: mockEmployee.id,
        email: mockEmployee.email,
        role: mockEmployee.role,
      });

      expect(result.employee).not.toHaveProperty('password');
    });

    it('não deve gerar um token quando as credenciais são inválidas', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(
        service.login(loginData),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it('não deve gerar um token quando a password está incorreta', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      vi.mocked(bcrypt.compare).mockImplementation(async () => false);

      await expect(
        service.login(loginData),
      ).rejects.toThrow(UnauthorizedException);

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });
  });
});
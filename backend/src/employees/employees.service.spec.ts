import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { compare } from 'bcryptjs';

import { EmployeesService } from './employees.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('EmployeesService', () => {
  let service: EmployeesService;

  const mockPrismaService = {
    employee: {
      count: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockEmployee = {
    id: 1,
    name: 'Nelson Geovetty',
    email: 'nelson@lavandariapro.pt',
    role: 'ADMIN',
    active: true,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmployeesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<EmployeesService>(EmployeesService);
  });

  // FIND ALL

  describe('findAll', () => {
    it('deve listar funcionários por ordem decrescente de criação', async () => {
      mockPrismaService.employee.findMany.mockResolvedValue([mockEmployee]);

      const result = await service.findAll();

      expect(result).toEqual([mockEmployee]);

      expect(mockPrismaService.employee.findMany).toHaveBeenCalledWith({
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      expect(result[0]).not.toHaveProperty('password');
    });
  });

  // FIND ONE

  describe('findOne', () => {
    it('deve devolver um funcionário quando o ID existe', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);

      const result = await service.findOne(1);

      expect(result).toEqual(mockEmployee);

      expect(mockPrismaService.employee.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });

      expect(result).not.toHaveProperty('password');
    });

    it('deve lançar NotFoundException quando o funcionário não existe', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // CREATE

  describe('create', () => {
    const createData = {
      name: 'Carlos Mendes',
      email: 'carlos@lavandariapro.pt',
      password: 'Password123!',
    };

    it('deve criar um funcionário com password encriptada', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);
      mockPrismaService.employee.create.mockImplementation(
        async ({ data, select }) => ({
          id: 2,
          name: data.name,
          email: data.email,
          role: data.role ?? 'EMPLOYEE',
          active: true,
          createdAt: new Date(),
        }),
      );

      const result = await service.create(createData);

      expect(result.name).toBe(createData.name);
      expect(result.email).toBe(createData.email);

      const createCall =
        mockPrismaService.employee.create.mock.calls[0][0];

      expect(
        await compare(
          createData.password,
          createCall.data.password,
        ),
      ).toBe(true);

      expect(createCall.data.password).not.toBe(createData.password);

      expect(createCall.select).toEqual({
        id: true,
        name: true,
        email: true,
        role: true,
        active: true,
        createdAt: true,
      });

      expect(result).not.toHaveProperty('password');
    });

    it('deve atribuir o papel EMPLOYEE quando não é indicado um papel', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);
      mockPrismaService.employee.create.mockImplementation(
        async ({ data }) => ({
          ...mockEmployee,
          ...data,
          role: data.role ?? 'EMPLOYEE',
        }),
      );

      const result = await service.create(createData);

      const createCall =
        mockPrismaService.employee.create.mock.calls[0][0];

      expect(createCall.data).not.toHaveProperty('role');
      expect(result.role).toBe('EMPLOYEE');
    });

    it('deve permitir criar um funcionário com papel ADMIN', async () => {
      const data = {
        ...createData,
        role: 'ADMIN' as const,
      };

      mockPrismaService.employee.findUnique.mockResolvedValue(null);
      mockPrismaService.employee.create.mockResolvedValue({
        ...mockEmployee,
        ...data,
      });

      const result = await service.create(data);

      expect(
        mockPrismaService.employee.create.mock.calls[0][0].data.role,
      ).toBe('ADMIN');

      expect(result.role).toBe('ADMIN');
    });

    it('deve lançar ConflictException quando o email já existe', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);

      await expect(service.create(createData)).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrismaService.employee.create).not.toHaveBeenCalled();
    });
  });

  // UPDATE

  describe('update', () => {
    it('deve atualizar os dados de um funcionário existente', async () => {
      const updateData = {
        name: 'Nelson Jaime',
        email: 'novo@lavandariapro.pt',
      };

      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.findFirst.mockResolvedValue(null);
      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        ...updateData,
      });

      const result = await service.update(1, updateData);

      expect(result.name).toBe(updateData.name);
      expect(result.email).toBe(updateData.email);

      expect(mockPrismaService.employee.findFirst).toHaveBeenCalledWith({
        where: {
          email: updateData.email,
          id: { not: 1 },
        },
      });

      expect(mockPrismaService.employee.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });
    });

    it('deve lançar NotFoundException quando o funcionário não existe', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, { name: 'Novo nome' }),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrismaService.employee.update).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException quando o email pertence a outro funcionário', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.findFirst.mockResolvedValue({
        ...mockEmployee,
        id: 2,
      });

      await expect(
        service.update(1, { email: 'outro@lavandariapro.pt' }),
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.employee.update).not.toHaveBeenCalled();
    });

    it('não deve verificar emails duplicados quando o email não é alterado', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        name: 'Novo nome',
      });

      await service.update(1, { name: 'Novo nome' });

      expect(mockPrismaService.employee.findFirst).not.toHaveBeenCalled();
    });

    it('deve encriptar a nova password antes de atualizar', async () => {
      const newPassword = 'NovaPassword123!';

      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.update.mockImplementation(
        async ({ data }) => ({
          ...mockEmployee,
          password: data.password,
        }),
      );

      await service.update(1, { password: newPassword });

      const updateCall =
        mockPrismaService.employee.update.mock.calls[0][0];

      expect(
        await compare(
          newPassword,
          updateCall.data.password,
        ),
      ).toBe(true);

      expect(updateCall.data.password).not.toBe(newPassword);
    });

    it('deve permitir alterar o papel de ADMIN quando existe outro administrador ativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.count.mockResolvedValue(1);
      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        role: 'EMPLOYEE',
      });

      const result = await service.update(1, {
        role: 'EMPLOYEE',
      });

      expect(mockPrismaService.employee.count).toHaveBeenCalledWith({
        where: {
          id: { not: 1 },
          role: 'ADMIN',
          active: true,
        },
      });

      expect(result.role).toBe('EMPLOYEE');
    });

    it('deve impedir alterar o papel do último administrador ativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.count.mockResolvedValue(0);

      await expect(
        service.update(1, { role: 'EMPLOYEE' }),
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.employee.update).not.toHaveBeenCalled();
    });

    it('não deve verificar outros administradores quando o funcionário não é ADMIN', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        role: 'EMPLOYEE',
      });

      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        role: 'ADMIN',
      });

      await service.update(1, { role: 'ADMIN' });

      expect(mockPrismaService.employee.count).not.toHaveBeenCalled();
    });

    it('não deve verificar outros administradores quando o funcionário já está inativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        active: false,
      });

      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        active: false,
        role: 'EMPLOYEE',
      });

      await service.update(1, { role: 'EMPLOYEE' });

      expect(mockPrismaService.employee.count).not.toHaveBeenCalled();
    });
  });

  // SET ACTIVE

  describe('setActive', () => {
    it('deve desativar um funcionário', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        role: 'EMPLOYEE',
      });

      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        active: false,
        role: 'EMPLOYEE',
      });

      const result = await service.setActive(2, false, 1);

      expect(result.active).toBe(false);

      expect(mockPrismaService.employee.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { active: false },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });
    });

    it('deve ativar um funcionário', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        active: false,
        role: 'EMPLOYEE',
      });

      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        active: true,
        role: 'EMPLOYEE',
      });

      const result = await service.setActive(2, true, 1);

      expect(result.active).toBe(true);

      expect(mockPrismaService.employee.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { active: true },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          active: true,
          createdAt: true,
        },
      });
    });

    it('deve impedir que um administrador desative a própria conta', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);

      await expect(
        service.setActive(1, false, 1),
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.employee.update).not.toHaveBeenCalled();
    });

    it('deve impedir desativar o último administrador ativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.count.mockResolvedValue(0);

      await expect(
        service.setActive(1, false, 2),
      ).rejects.toThrow(ConflictException);

      expect(mockPrismaService.employee.update).not.toHaveBeenCalled();
    });

    it('deve permitir desativar um administrador quando existe outro administrador ativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee);
      mockPrismaService.employee.count.mockResolvedValue(1);
      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        active: false,
      });

      const result = await service.setActive(1, false, 2);

      expect(result.active).toBe(false);
      expect(mockPrismaService.employee.count).toHaveBeenCalled();
    });

    it('não deve verificar outros administradores ao desativar um funcionário comum', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        role: 'EMPLOYEE',
      });

      mockPrismaService.employee.update.mockResolvedValue({
        ...mockEmployee,
        role: 'EMPLOYEE',
        active: false,
      });

      await service.setActive(2, false, 1);

      expect(mockPrismaService.employee.count).not.toHaveBeenCalled();
    });

    it('deve lançar NotFoundException quando o funcionário não existe', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null);

      await expect(
        service.setActive(999, false, 1),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrismaService.employee.update).not.toHaveBeenCalled();
    });
  });
});
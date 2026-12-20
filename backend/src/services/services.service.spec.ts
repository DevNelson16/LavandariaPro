import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { ServicesService } from './services.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ServicesService', () => {
  let service: ServicesService;

  const mockPrismaService = {
    service: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockService = {
    id: 1,
    name: 'Lavagem de tapetes',
    description: 'Lavagem premium de tapetes',
    price: 25,
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ServicesService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ServicesService>(ServicesService);
  });

  // FIND ALL

  describe('findAll', () => {
    it('deve listar todos os serviços por ordem decrescente de criação', async () => {
      const services = [mockService];

      mockPrismaService.service.findMany.mockResolvedValue(services);

      const result = await service.findAll();

      expect(result).toEqual(services);

      expect(mockPrismaService.service.findMany).toHaveBeenCalledWith({
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  });

  describe('findPublic', () => {
    it('deve listar apenas serviços ativos por ordem decrescente de criação', async () => {
      const services = [mockService];

      mockPrismaService.service.findMany.mockResolvedValue(services);

      const result = await service.findPublic();

      expect(result).toEqual(services);

      expect(mockPrismaService.service.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  });

  // FIND ONE

  describe('findOne', () => {
    it('deve devolver um serviço quando o ID existe', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);

      const result = await service.findOne(1);

      expect(result).toEqual(mockService);

      expect(mockPrismaService.service.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('deve lançar NotFoundException quando o serviço não existe', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // CREATE

  describe('create', () => {
    const createData = {
      name: 'Lavagem de tapetes',
      description: 'Lavagem premium de tapetes',
      price: 25,
    };

    it('deve criar um serviço quando o nome ainda não existe', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(null);
      mockPrismaService.service.create.mockResolvedValue(mockService);

      const result = await service.create(createData);

      expect(result).toEqual(mockService);

      expect(mockPrismaService.service.findUnique).toHaveBeenCalledWith({
        where: { name: createData.name },
      });

      expect(mockPrismaService.service.create).toHaveBeenCalledWith({
        data: createData,
      });
    });

    it('deve lançar ConflictException quando já existe um serviço com o mesmo nome', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);

      await expect(service.create(createData)).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrismaService.service.create).not.toHaveBeenCalled();
    });
  });

  // UPDATE

  describe('update', () => {
    const updateData = {
      name: 'Lavagem de tapetes premium',
      price: 30,
    };

    it('deve atualizar um serviço existente', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);
      mockPrismaService.service.findFirst.mockResolvedValue(null);
      mockPrismaService.service.update.mockResolvedValue({
        ...mockService,
        ...updateData,
      });

      const result = await service.update(1, updateData);

      expect(result).toEqual({
        ...mockService,
        ...updateData,
      });

      expect(mockPrismaService.service.findFirst).toHaveBeenCalledWith({
        where: {
          name: updateData.name,
          id: { not: 1 },
        },
      });

      expect(mockPrismaService.service.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateData,
      });
    });

    it('deve lançar NotFoundException quando o serviço não existe', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(null);

      await expect(service.update(999, updateData)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrismaService.service.update).not.toHaveBeenCalled();
    });

    it('deve lançar ConflictException quando outro serviço já tem o mesmo nome', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);
      mockPrismaService.service.findFirst.mockResolvedValue({
        ...mockService,
        id: 2,
      });

      await expect(service.update(1, updateData)).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrismaService.service.update).not.toHaveBeenCalled();
    });

    it('não deve verificar nomes duplicados quando o nome não é alterado', async () => {
      const data = {
        price: 30,
      };

      mockPrismaService.service.findUnique.mockResolvedValue(mockService);
      mockPrismaService.service.update.mockResolvedValue({
        ...mockService,
        ...data,
      });

      const result = await service.update(1, data);

      expect(result.price).toBe(30);

      expect(mockPrismaService.service.findFirst).not.toHaveBeenCalled();

      expect(mockPrismaService.service.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data,
      });
    });
  });

  // SET ACTIVE

  describe('setActive', () => {
    it('deve ativar um serviço', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);
      mockPrismaService.service.update.mockResolvedValue({
        ...mockService,
        active: true,
      });

      const result = await service.setActive(1, true);

      expect(result.active).toBe(true);

      expect(mockPrismaService.service.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { active: true },
      });
    });

    it('deve desativar um serviço', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(mockService);
      mockPrismaService.service.update.mockResolvedValue({
        ...mockService,
        active: false,
      });

      const result = await service.setActive(1, false);

      expect(result.active).toBe(false);

      expect(mockPrismaService.service.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { active: false },
      });
    });

    it('deve lançar NotFoundException quando o serviço não existe', async () => {
      mockPrismaService.service.findUnique.mockResolvedValue(null);

      await expect(service.setActive(999, false)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrismaService.service.update).not.toHaveBeenCalled();
    });
  });
});
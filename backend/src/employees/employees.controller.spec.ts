import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';

import { EmployeesController } from './employees.controller.js';
import { EmployeesService } from './employees.service.js';

describe('EmployeesController', () => {
  let controller: EmployeesController;

  const mockEmployeesService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setActive: vi.fn(),
  };

  const mockEmployee = {
    id: 1,
    name: 'Nelson Geovetty',
    email: 'nelson@lavandariapro.pt',
    role: 'ADMIN',
    active: true,
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeesController],
      providers: [
        {
          provide: EmployeesService,
          useValue: mockEmployeesService,
        },
      ],
    }).compile();

    controller = module.get<EmployeesController>(EmployeesController);
  });

  describe('findAll', () => {
    it('deve devolver a lista de funcionários', async () => {
      mockEmployeesService.findAll.mockResolvedValue([mockEmployee]);

      const result = await controller.findAll();

      expect(result).toEqual([mockEmployee]);
      expect(mockEmployeesService.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe('findOne', () => {
    it('deve devolver um funcionário pelo ID', async () => {
      mockEmployeesService.findOne.mockResolvedValue(mockEmployee);

      const result = await controller.findOne(1);

      expect(result).toEqual(mockEmployee);
      expect(mockEmployeesService.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('create', () => {
    it('deve criar um funcionário com os dados recebidos', async () => {
      const createData = {
        name: 'Carlos Mendes',
        email: 'carlos@lavandariapro.pt',
        password: 'Password123!',
        role: 'EMPLOYEE' as const,
      };

      mockEmployeesService.create.mockResolvedValue({
        ...mockEmployee,
        ...createData,
        id: 2,
      });

      const result = await controller.create(createData);

      expect(result).toEqual({
        ...mockEmployee,
        ...createData,
        id: 2,
      });

      expect(mockEmployeesService.create).toHaveBeenCalledWith(createData);
    });
  });

  describe('update', () => {
    it('deve atualizar um funcionário pelo ID', async () => {
      const updateData = {
        name: 'Nelson Jaime',
      };

      mockEmployeesService.update.mockResolvedValue({
        ...mockEmployee,
        ...updateData,
      });

      const result = await controller.update(1, updateData);

      expect(result.name).toBe('Nelson Jaime');

      expect(mockEmployeesService.update).toHaveBeenCalledWith(
        1,
        updateData,
      );
    });
  });

  describe('setActive', () => {
    it('deve desativar um funcionário e identificar o administrador que fez o pedido', async () => {
      mockEmployeesService.setActive.mockResolvedValue({
        ...mockEmployee,
        active: false,
      });

      const request = {
        user: {
          id: 10,
          email: 'admin@lavandariapro.pt',
          role: 'ADMIN',
        },
      };

      const result = await controller.setActive(2, false, request);

      expect(result.active).toBe(false);

      expect(mockEmployeesService.setActive).toHaveBeenCalledWith(
        2,
        false,
        10,
      );
    });

    it('deve ativar um funcionário', async () => {
      mockEmployeesService.setActive.mockResolvedValue({
        ...mockEmployee,
        active: true,
      });

      const request = {
        user: {
          id: 10,
          email: 'admin@lavandariapro.pt',
          role: 'ADMIN',
        },
      };

      const result = await controller.setActive(2, true, request);

      expect(result.active).toBe(true);

      expect(mockEmployeesService.setActive).toHaveBeenCalledWith(
        2,
        true,
        10,
      );
    });
  });
});
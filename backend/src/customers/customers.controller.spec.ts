import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'

import { CustomersController } from './customers.controller.js'
import { CustomersService } from './customers.service.js'

describe('CustomersController', () => {
  let controller: CustomersController

  const mockCustomersService = {
    findAll: vi.fn(),
    findInactive: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    activate: vi.fn(),
    generateActivationToken: vi.fn(),
  }

  const mockCustomer = {
    id: 1,
    name: 'Nelson Geovetty',
    phone: '912345678',
    email: 'nelson@example.com',
    active: true,
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [
        {
          provide: CustomersService,
          useValue: mockCustomersService,
        },
      ],
    }).compile()

    controller = module.get<CustomersController>(CustomersController)
  })

  describe('findAll', () => {
    it('deve devolver a lista de clientes', async () => {
      mockCustomersService.findAll.mockResolvedValue([mockCustomer])

      const result = await controller.findAll()

      expect(result).toEqual([mockCustomer])
      expect(mockCustomersService.findAll).toHaveBeenCalledTimes(1)
    })
  })

  describe('findInactive', () => {
    it('deve devolver a lista de clientes inativos', async () => {
      const inactiveCustomer = {
        ...mockCustomer,
        active: false,
      }

      mockCustomersService.findInactive.mockResolvedValue([inactiveCustomer])

      const result = await controller.findInactive()

      expect(result).toEqual([inactiveCustomer])
      expect(mockCustomersService.findInactive).toHaveBeenCalledTimes(1)
    })
  })

  describe('findOne', () => {
    it('deve devolver um cliente pelo ID', async () => {
      mockCustomersService.findOne.mockResolvedValue(mockCustomer)

      const result = await controller.findOne(1)

      expect(result).toEqual(mockCustomer)
      expect(mockCustomersService.findOne).toHaveBeenCalledWith(1)
    })
  })

  describe('create', () => {
    it('deve criar um cliente com os dados recebidos', async () => {
      const createData = {
        name: 'Carlos Mendes',
        phone: '923456789',
        email: 'carlos@example.com',
      }

      mockCustomersService.create.mockResolvedValue({
        ...mockCustomer,
        ...createData,
        id: 2,
      })

      const result = await controller.create(createData)

      expect(result).toEqual({
        ...mockCustomer,
        ...createData,
        id: 2,
      })

      expect(mockCustomersService.create).toHaveBeenCalledWith(createData)
    })
  })

  describe('update', () => {
    it('deve atualizar um cliente pelo ID', async () => {
      const updateData = {
        name: 'Nelson Jaime',
      }

      mockCustomersService.update.mockResolvedValue({
        ...mockCustomer,
        ...updateData,
      })

      const result = await controller.update(1, updateData)

      expect(result.name).toBe('Nelson Jaime')

      expect(mockCustomersService.update).toHaveBeenCalledWith(1, updateData)
    })
  })

  describe('remove', () => {
    it('deve eliminar um cliente pelo ID', async () => {
      mockCustomersService.remove.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      const result = await controller.remove(1)

      expect(result.active).toBe(false)
      expect(mockCustomersService.remove).toHaveBeenCalledWith(1)
    })
  })

   describe('activate', () => {
    it('deve reativar um cliente pelo ID', async () => {
      mockCustomersService.activate.mockResolvedValue(mockCustomer);

      const result = await controller.activate(1);

      expect(result.active).toBe(true);
      expect(mockCustomersService.activate).toHaveBeenCalledWith(1);
    });
  });

  describe('generateActivationToken', () => {
    it('deve gerar um token de ativação para o cliente', async () => {
      const activationResult = {
        message: 'Token de ativação gerado.',
        token: 'abc123token',
        expiresAt: new Date('2026-12-28T09:00:00.000Z'),
      };

      mockCustomersService.generateActivationToken.mockResolvedValue(
        activationResult,
      );

      const result = await controller.generateActivationToken(1);

      expect(result).toEqual(activationResult);

      expect(
        mockCustomersService.generateActivationToken,
      ).toHaveBeenCalledWith(1);
    });
  });
});
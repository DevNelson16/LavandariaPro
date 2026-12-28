import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'
import { ForbiddenException } from '@nestjs/common'

import { OrdersController } from './orders.controller.js'
import { OrdersService } from './orders.service.js'
import type { AuthenticatedRequest } from '../common/types/authenticated-request.js'

describe('OrdersController', () => {
  let controller: OrdersController

  const mockOrdersService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    findByCustomerId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  }

  const mockOrder = {
    id: 1,
    customerId: 1,
    employeeId: 2,
    status: 'RECEIVED',
    notes: 'Encomenda recebida',
  }

  const adminRequest = {
    user: {
      id: 10,
      email: 'admin@lavandariapro.pt',
      role: 'ADMIN',
    },
  } as unknown as AuthenticatedRequest

  const employeeRequest = {
    user: {
      id: 20,
      email: 'funcionario@lavandariapro.pt',
      role: 'EMPLOYEE',
    },
  } as unknown as AuthenticatedRequest
  const customerRequest = {
    user: {
      id: 30,
      name: 'Cliente Teste',
      email: 'cliente@example.com',
      role: 'CUSTOMER',
      type: 'customer',
    },
  } as unknown as AuthenticatedRequest

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: OrdersService,
          useValue: mockOrdersService,
        },
      ],
    }).compile()

    controller = module.get<OrdersController>(OrdersController)
  })

  describe('findAll', () => {
    it('deve devolver a lista de encomendas', async () => {
      mockOrdersService.findAll.mockResolvedValue([mockOrder])

      const result = await controller.findAll()

      expect(result).toEqual([mockOrder])
      expect(mockOrdersService.findAll).toHaveBeenCalledTimes(1)
    })
  })

  describe('findOne', () => {
    it('deve devolver uma encomenda pelo ID', async () => {
      mockOrdersService.findOne.mockResolvedValue(mockOrder)

      const result = await controller.findOne(1)

      expect(result).toEqual(mockOrder)
      expect(mockOrdersService.findOne).toHaveBeenCalledWith(1)
    })
  })

  describe('findMyOrders', () => {
    it('deve devolver apenas as encomendas do cliente autenticado', async () => {
      const customerOrders = [
        {
          ...mockOrder,
          customerId: 30,
        },
      ]

      mockOrdersService.findByCustomerId.mockResolvedValue(customerOrders)

      const result = await controller.findMyOrders(customerRequest)

      expect(result).toEqual(customerOrders)

      expect(mockOrdersService.findByCustomerId).toHaveBeenCalledWith(30)
      expect(mockOrdersService.findByCustomerId).toHaveBeenCalledTimes(1)
    })
  })

  describe('create', () => {
    const createData = {
      customerId: 1,
      items: [
        {
          serviceId: 1,
          quantity: 2,
        },
      ],
    }

    it('deve criar uma encomenda e identificar o administrador', async () => {
      mockOrdersService.create.mockResolvedValue(mockOrder)

      const result = await controller.create(createData, adminRequest)

      expect(result).toEqual(mockOrder)
      expect(mockOrdersService.create).toHaveBeenCalledWith(
        createData,
        10,
        'ADMIN',
      )
    })

    it('deve permitir que um funcionário crie uma encomenda', async () => {
      mockOrdersService.create.mockResolvedValue(mockOrder)

      const result = await controller.create(createData, employeeRequest)

      expect(result).toEqual(mockOrder)
      expect(mockOrdersService.create).toHaveBeenCalledWith(
        createData,
        20,
        'EMPLOYEE',
      )
    })
  })

  describe('update', () => {
    it('deve permitir ao administrador atualizar todos os campos', async () => {
      const updateData = {
        status: 'IN_PROGRESS' as const,
        employeeId: 3,
        estimatedDeliveryAt: '2026-12-20',
      }

      mockOrdersService.update.mockResolvedValue(mockOrder)

      const result = await controller.update(1, updateData, adminRequest)

      expect(result).toEqual(mockOrder)
      expect(mockOrdersService.update).toHaveBeenCalledWith(1, updateData, 10)
    })

    it('deve permitir ao funcionário atualizar o estado e as notas', async () => {
      const updateData = {
        status: 'IN_PROGRESS' as const,
        notes: 'Em tratamento',
      }

      mockOrdersService.update.mockResolvedValue(mockOrder)

      const result = await controller.update(1, updateData, employeeRequest)

      expect(result).toEqual(mockOrder)
      expect(mockOrdersService.update).toHaveBeenCalledWith(1, updateData, 20)
    })

    it('não deve permitir ao funcionário alterar o funcionário atribuído', async () => {
      const updateData = {
        employeeId: 3,
      }

      await expect(async () =>
        controller.update(1, updateData, employeeRequest),
      ).rejects.toThrow(ForbiddenException)

      expect(mockOrdersService.update).not.toHaveBeenCalled()
    })

    it('não deve permitir ao funcionário alterar a data estimada de entrega', async () => {
      const updateData = {
        estimatedDeliveryAt: '2026-12-20',
      }

      await expect(async () =>
        controller.update(1, updateData, employeeRequest),
      ).rejects.toThrow(ForbiddenException)

      expect(mockOrdersService.update).not.toHaveBeenCalled()
    })

    it('deve permitir ao funcionário atualizar outros campos sem alterar os campos restritos', async () => {
      const updateData = {
        notes: 'Cliente contactado',
      }

      mockOrdersService.update.mockResolvedValue(mockOrder)

      const result = await controller.update(1, updateData, employeeRequest)

      expect(result).toEqual(mockOrder)
      expect(mockOrdersService.update).toHaveBeenCalledWith(1, updateData, 20)
    })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import {
  EmployeeRole,
  PickupRequestStatus,
  PickupRequestType,
} from '@prisma/client'
import { PrismaService } from '../prisma/prisma.service.js'
import { PickupRequestsService } from './pickup-requests.service.js'

describe('PickupRequestsService', () => {
  let service: PickupRequestsService

  const mockPrismaService = {
    service: {
      findMany: vi.fn(),
    },
    pickupRequest: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  const mockService = {
    id: 1,
    name: 'Lavagem de tapetes',
    price: 25,
    active: true,
  }

  const mockRequest = {
    id: 1,
    customerName: 'João Silva',
    phone: '912345678',
    email: 'joao@email.com',
    pickupAddress: 'Rua Principal, Lisboa',
    deliveryAddress: 'Avenida Central, Lisboa',
    pickupDate: new Date('2027-01-10'),
    pickupTime: '09:00',
    deliveryDate: new Date('2027-01-12'),
    deliveryTime: '17:00',
    requestType: PickupRequestType.PICKUP_AND_DELIVERY,
    status: PickupRequestStatus.PENDING,
    notes: 'Contactar antes de chegar.',
    orderId: null,
  }

  const createData = {
    customerName: 'João Silva',
    phone: '912345678',
    email: 'joao@email.com',
    pickupAddress: 'Rua Principal, Lisboa',
    deliveryAddress: 'Avenida Central, Lisboa',
    pickupDate: '2027-01-10',
    pickupTime: '09:00',
    deliveryDate: '2027-01-12',
    deliveryTime: '17:00',
    requestType: PickupRequestType.PICKUP_AND_DELIVERY,
    notes: 'Contactar antes de chegar.',
    items: [{ serviceId: 1, quantity: 2 }],
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PickupRequestsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile()

    service = module.get<PickupRequestsService>(PickupRequestsService)
  })

  // CREATE

  describe('create', () => {
    it('deve criar um pedido público com os preços atuais dos serviços', async () => {
      const createdRequest = {
        ...mockRequest,
        items: [
          {
            serviceId: 1,
            serviceName: 'Lavagem de tapetes',
            quantity: 2,
            unitPrice: 25,
            subtotal: 50,
          },
        ],
      }

      mockPrismaService.service.findMany.mockResolvedValue([mockService])
      mockPrismaService.pickupRequest.create.mockResolvedValue(createdRequest)

      const result = await service.create(createData)

      expect(result).toEqual(createdRequest)

      expect(mockPrismaService.service.findMany).toHaveBeenCalled()

      const createCall =
        mockPrismaService.pickupRequest.create.mock.calls[0][0]

      expect(createCall.data).toMatchObject({
        customerName: createData.customerName,
        phone: createData.phone,
        requestType: createData.requestType,
        status: PickupRequestStatus.PENDING,
      })

      expect(createCall.data.items.create).toHaveLength(1)

      expect(createCall.data.items.create[0]).toMatchObject({
        serviceId: 1,
        serviceName: 'Lavagem de tapetes',
        quantity: 2,
      })

      expect(createCall.data.items.create[0].unitPrice.toString()).toBe('25')
      expect(createCall.data.items.create[0].subtotal.toString()).toBe('50')
    })

    it('deve rejeitar serviços inexistentes ou inativos', async () => {
      mockPrismaService.service.findMany.mockResolvedValue([])

      await expect(service.create(createData)).rejects.toThrow(
        BadRequestException,
      )

      expect(mockPrismaService.pickupRequest.create).not.toHaveBeenCalled()
    })

    it('deve exigir os dados de recolha quando a modalidade inclui recolha', async () => {
      const data = {
        ...createData,
        pickupAddress: undefined,
      }

      await expect(service.create(data)).rejects.toThrow(BadRequestException)

      expect(mockPrismaService.service.findMany).not.toHaveBeenCalled()
    })

    it('deve exigir os dados de entrega quando a modalidade inclui entrega', async () => {
      const data = {
        ...createData,
        deliveryAddress: undefined,
      }

      await expect(service.create(data)).rejects.toThrow(BadRequestException)

      expect(mockPrismaService.service.findMany).not.toHaveBeenCalled()
    })

    it('deve rejeitar uma data de recolha no passado', async () => {
      const data = {
        ...createData,
        pickupDate: '2020-01-01',
      }

      await expect(service.create(data)).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar uma data de entrega no passado', async () => {
      const data = {
        ...createData,
        deliveryDate: '2020-01-01',
      }

      await expect(service.create(data)).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar uma entrega anterior à recolha', async () => {
      const data = {
        ...createData,
        pickupDate: '2027-01-15',
        deliveryDate: '2027-01-10',
      }

      await expect(service.create(data)).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar um serviço que não esteja presente no mapa de serviços', async () => {
      mockPrismaService.service.findMany.mockResolvedValue([
        {
          ...mockService,
          id: 999,
        },
      ])

      await expect(service.create(createData)).rejects.toThrow(
        'Serviço inválido.',
      )
    })
  })

  // FIND ALL

  describe('findAll', () => {
    it('deve listar todos os pedidos por ordem decrescente de criação', async () => {
      const requests = [mockRequest]

      mockPrismaService.pickupRequest.findMany.mockResolvedValue(requests)

      const result = await service.findAll()

      expect(result).toEqual(requests)

      expect(mockPrismaService.pickupRequest.findMany).toHaveBeenCalledWith({
        include: {
          items: {
            include: {
              service: true,
            },
          },
          order: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })
    })
  })

  // FIND ONE

  describe('findOne', () => {
    it('deve devolver um pedido quando o ID existe', async () => {
      mockPrismaService.pickupRequest.findUnique.mockResolvedValue(mockRequest)

      const result = await service.findOne(1)

      expect(result).toEqual(mockRequest)

      expect(mockPrismaService.pickupRequest.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          items: {
            include: {
              service: true,
            },
          },
          order: true,
        },
      })
    })

    it('deve lançar NotFoundException quando o pedido não existe', async () => {
      mockPrismaService.pickupRequest.findUnique.mockResolvedValue(null)

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException)
    })
  })

  // UPDATE STATUS

  describe('updateStatus', () => {
    it('deve aprovar um pedido pendente', async () => {
      mockPrismaService.pickupRequest.findUnique
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: PickupRequestStatus.APPROVED,
        })

      mockPrismaService.pickupRequest.updateMany.mockResolvedValue({
        count: 1,
      })

      const result = await service.updateStatus(1, PickupRequestStatus.APPROVED)

      expect(result.status).toBe(PickupRequestStatus.APPROVED)

      expect(mockPrismaService.pickupRequest.updateMany).toHaveBeenCalledWith({
        where: {
          id: 1,
          status: PickupRequestStatus.PENDING,
        },
        data: {
          status: PickupRequestStatus.APPROVED,
        },
      })
    })

    it('deve rejeitar um pedido pendente', async () => {
      mockPrismaService.pickupRequest.findUnique
        .mockResolvedValueOnce(mockRequest)
        .mockResolvedValueOnce({
          ...mockRequest,
          status: PickupRequestStatus.REJECTED,
        })

      mockPrismaService.pickupRequest.updateMany.mockResolvedValue({
        count: 1,
      })

      const result = await service.updateStatus(1, PickupRequestStatus.REJECTED)

      expect(result.status).toBe(PickupRequestStatus.REJECTED)
    })

    it('deve rejeitar estados diferentes de APPROVED e REJECTED', async () => {
      await expect(
        service.updateStatus(1, PickupRequestStatus.CONVERTED),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve lançar NotFoundException quando o pedido não existe', async () => {
      mockPrismaService.pickupRequest.findUnique.mockResolvedValue(null)

      await expect(
        service.updateStatus(999, PickupRequestStatus.APPROVED),
      ).rejects.toThrow(NotFoundException)
    })

    it('deve impedir a alteração de um pedido que não esteja pendente', async () => {
      mockPrismaService.pickupRequest.findUnique.mockResolvedValue({
        ...mockRequest,
        status: PickupRequestStatus.APPROVED,
      })

      await expect(
        service.updateStatus(1, PickupRequestStatus.REJECTED),
      ).rejects.toThrow(ConflictException)

      expect(mockPrismaService.pickupRequest.updateMany).not.toHaveBeenCalled()
    })

    it('deve detetar uma alteração concorrente do estado', async () => {
      mockPrismaService.pickupRequest.findUnique.mockResolvedValue(mockRequest)

      mockPrismaService.pickupRequest.updateMany.mockResolvedValue({
        count: 0,
      })

      await expect(
        service.updateStatus(1, PickupRequestStatus.APPROVED),
      ).rejects.toThrow(ConflictException)
    })
  })

  // CONVERT

  describe('convert', () => {
    const mockAdmin = {
      id: 10,
      role: EmployeeRole.ADMIN,
      active: true,
    }

    const mockCustomer = {
      id: 5,
      name: 'João Silva',
      phone: '912345678',
      email: 'joao@email.com',
      address: 'Rua Principal, Lisboa',
      active: true,
    }

    const mockApprovedRequest = {
      ...mockRequest,
      status: PickupRequestStatus.APPROVED,
      items: [
        {
          serviceId: 1,
          serviceName: 'Lavagem de tapetes',
          quantity: 2,
          unitPrice: 25,
          subtotal: 50,
        },
      ],
    }

    const mockOrder = {
      id: 20,
      customerId: 5,
      employeeId: 10,
      total: 50,
    }

    it('deve converter um pedido aprovado numa encomenda preservando o nome histórico do serviço', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
          update: vi.fn().mockResolvedValue({}),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(mockAdmin),
        },
        customer: {
          findUnique: vi.fn().mockResolvedValue(mockCustomer),
        },
        order: {
          create: vi.fn().mockResolvedValue(mockOrder),
          findUnique: vi.fn().mockResolvedValue(mockOrder),
        },
        orderActivity: {
          create: vi.fn().mockResolvedValue({}),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      const result = await service.convert(1, 10)

      expect(result).toEqual(mockOrder)

      const orderCreateCall = transaction.order.create.mock.calls[0][0]
      const createdItem = orderCreateCall.data.items.create[0]

      expect(createdItem).toMatchObject({
        serviceId: 1,
        serviceName: 'Lavagem de tapetes',
        quantity: 2,
      })

      expect(createdItem.unitPrice.toString()).toBe('25')
      expect(createdItem.subtotal.toString()).toBe('50')

      expect(transaction.orderActivity.create).toHaveBeenCalledWith({
        data: {
          orderId: 20,
          employeeId: 10,
          action: 'ORDER_CREATED',
          description: 'Encomenda criada a partir do pedido público #1.',
        },
      })

      expect(transaction.pickupRequest.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          status: PickupRequestStatus.CONVERTED,
          orderId: 20,
        },
      })
    })

    it('deve criar um novo cliente quando o telefone ainda não existe', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
          update: vi.fn().mockResolvedValue({}),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(mockAdmin),
        },
        customer: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce(null),
          create: vi.fn().mockResolvedValue(mockCustomer),
        },
        order: {
          create: vi.fn().mockResolvedValue(mockOrder),
          findUnique: vi.fn().mockResolvedValue(mockOrder),
        },
        orderActivity: {
          create: vi.fn().mockResolvedValue({}),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await service.convert(1, 10)

      expect(transaction.customer.create).toHaveBeenCalledWith({
        data: {
          name: mockApprovedRequest.customerName,
          phone: mockApprovedRequest.phone,
          email: mockApprovedRequest.email,
          address:
            mockApprovedRequest.pickupAddress ??
            mockApprovedRequest.deliveryAddress ??
            null,
        },
      })

      expect(transaction.order.create).toHaveBeenCalled()
    })

    it('deve rejeitar a conversão de um pedido inexistente', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(null),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(999, 10)).rejects.toThrow(NotFoundException)
    })

    it('deve impedir a conversão de um pedido não aprovado', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockRequest),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(BadRequestException)
    })

    it('deve impedir a conversão de um pedido já associado a uma encomenda', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue({
            ...mockApprovedRequest,
            orderId: 20,
          }),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(ConflictException)
    })

    it('deve rejeitar um utilizador que não seja administrador ativo', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue({
            ...mockAdmin,
            role: EmployeeRole.EMPLOYEE,
          }),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar a conversão quando o administrador não existe', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(null),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar a conversão quando o administrador está inativo', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue({
            ...mockAdmin,
            active: false,
          }),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar um email que já pertence a outro cliente', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(mockAdmin),
        },
        customer: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce(null)
            .mockResolvedValueOnce({
              id: 99,
              email: mockApprovedRequest.email,
            }),
          create: vi.fn(),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(ConflictException)

      expect(transaction.customer.create).not.toHaveBeenCalled()
    })

    it('deve rejeitar email pertencente a outro cliente quando o telefone já existe', async () => {
      const existingCustomer = {
        ...mockCustomer,
        email: 'outro@email.com',
      }

      const otherCustomer = {
        id: 99,
        email: mockApprovedRequest.email,
      }

      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(mockAdmin),
        },
        customer: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce(existingCustomer)
            .mockResolvedValueOnce(otherCustomer),
          create: vi.fn(),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(ConflictException)

      expect(transaction.customer.create).not.toHaveBeenCalled()
    })

    it('deve rejeitar um cliente inativo', async () => {
      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(mockApprovedRequest),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(mockAdmin),
        },
        customer: {
          findUnique: vi.fn().mockResolvedValue({
            ...mockCustomer,
            active: false,
          }),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(BadRequestException)
    })

    it('deve impedir a conversão de um pedido sem serviços', async () => {
      const requestWithoutItems = {
        ...mockApprovedRequest,
        items: [],
      }

      const transaction = {
        pickupRequest: {
          findUnique: vi.fn().mockResolvedValue(requestWithoutItems),
        },
        employee: {
          findUnique: vi.fn().mockResolvedValue(mockAdmin),
        },
        customer: {
          findUnique: vi.fn().mockResolvedValue(mockCustomer),
          create: vi.fn(),
        },
      }

      mockPrismaService.$transaction.mockImplementation(async callback =>
        callback(transaction),
      )

      await expect(service.convert(1, 10)).rejects.toThrow(
        'Não é possível converter um pedido sem serviços.',
      )
    })
  })
})
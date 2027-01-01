import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException, NotFoundException } from '@nestjs/common'
import { Prisma, OrderStatus } from '@prisma/client'

import { OrdersService } from './orders.service.js'
import { PrismaService } from '../prisma/prisma.service.js'

describe('OrdersService', () => {
  let service: OrdersService

  const prismaMock = {
    order: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    customer: {
      findUnique: vi.fn(),
    },
    employee: {
      findUnique: vi.fn(),
    },
    service: {
      findMany: vi.fn(),
    },
    orderActivity: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => Promise<unknown>) =>
        callback(prismaMock),
    )

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile()

    service = module.get<OrdersService>(OrdersService)
  })

  describe('findByCustomerId', () => {
    it('deve devolver apenas as encomendas do cliente autenticado', async () => {
      const orders = [
        {
          id: 10,
          status: OrderStatus.RECEIVED,
          total: new Prisma.Decimal(20),
        },
      ]

      prismaMock.order.findMany.mockResolvedValue(orders)

      const result = await service.findByCustomerId(10)

      expect(result).toEqual(orders)

      expect(prismaMock.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            customerId: 10,
          },
        }),
      )
    })

    it('não deve consultar dados de outros clientes', async () => {
      prismaMock.order.findMany.mockResolvedValue([])

      await service.findByCustomerId(10)

      const query = prismaMock.order.findMany.mock.calls[0][0]

      expect(query.where).toEqual({
        customerId: 10,
      })

      expect(query.select).not.toHaveProperty('customer')
      expect(query.select).not.toHaveProperty('employee')
    })
  })

  describe('findAll', () => {
    it('deve devolver todas as encomendas', async () => {
      const orders = [{ id: 1 }, { id: 2 }]

      prismaMock.order.findMany.mockResolvedValue(orders)

      await expect(service.findAll()).resolves.toEqual(orders)

      expect(prismaMock.order.findMany).toHaveBeenCalledOnce()
    })
  })

  describe('findOne', () => {
    it('deve devolver uma encomenda com o histórico', async () => {
      const order = {
        id: 1,
        status: OrderStatus.RECEIVED,
        orderActivities: [{ id: 1, action: 'ORDER_CREATED' }],
      }

      prismaMock.order.findUnique.mockResolvedValue(order)

      await expect(service.findOne(1)).resolves.toEqual({
        id: 1,
        status: OrderStatus.RECEIVED,
        activities: order.orderActivities,
      })
    })

    it('deve lançar NotFoundException quando a encomenda não existe', async () => {
      prismaMock.order.findUnique.mockResolvedValue(null)

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException)
    })
  })

  describe('create', () => {
    const orderData = {
      customerId: 1,
      items: [
        {
          serviceId: 1,
          quantity: 2,
        },
      ],
    }

    it('deve criar uma encomenda e registar o histórico', async () => {
      const customer = { id: 1, active: true }
      const employee = { id: 10, active: true }
      const laundryService = {
        id: 1,
        price: new Prisma.Decimal(10),
      }
      const createdOrder = { id: 100, total: new Prisma.Decimal(20) }

      prismaMock.customer.findUnique.mockResolvedValue(customer)
      prismaMock.employee.findUnique.mockResolvedValue(employee)
      prismaMock.service.findMany.mockResolvedValue([laundryService])
      prismaMock.order.create.mockResolvedValue(createdOrder)
      prismaMock.orderActivity.create.mockResolvedValue({})

      await expect(service.create(orderData, 10, 'EMPLOYEE')).resolves.toEqual(
        createdOrder,
      )

      expect(prismaMock.order.create).toHaveBeenCalledOnce()
      expect(prismaMock.orderActivity.create).toHaveBeenCalledWith({
        data: {
          orderId: 100,
          employeeId: 10,
          action: 'ORDER_CREATED',
          description: 'Encomenda criada.',
        },
      })
    })

    it('deve rejeitar clientes inexistentes ou inativos', async () => {
      prismaMock.customer.findUnique.mockResolvedValue(null)

      await expect(service.create(orderData, 10, 'EMPLOYEE')).rejects.toThrow(
        NotFoundException,
      )
    })

    it('deve rejeitar funcionários inexistentes ou inativos', async () => {
      prismaMock.customer.findUnique.mockResolvedValue({
        id: 1,
        active: true,
      })
      prismaMock.employee.findUnique.mockResolvedValue(null)

      await expect(service.create(orderData, 10, 'EMPLOYEE')).rejects.toThrow(
        BadRequestException,
      )
    })

    it('deve rejeitar serviços inexistentes ou inativos', async () => {
      prismaMock.customer.findUnique.mockResolvedValue({
        id: 1,
        active: true,
      })
      prismaMock.employee.findUnique.mockResolvedValue({
        id: 10,
        active: true,
      })
      prismaMock.service.findMany.mockResolvedValue([])

      await expect(service.create(orderData, 10, 'EMPLOYEE')).rejects.toThrow(
        BadRequestException,
      )
    })

    it('deve rejeitar datas de entrega anteriores à data atual', async () => {
      prismaMock.customer.findUnique.mockResolvedValue({
        id: 1,
        active: true,
      })

      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)

      const invalidOrder = {
        ...orderData,
        estimatedDeliveryAt: yesterday.toISOString(),
      }

      await expect(
        service.create(invalidOrder, 10, 'EMPLOYEE'),
      ).rejects.toThrow(BadRequestException)
    })
  })

  describe('update', () => {
    it('deve rejeitar a edição de encomendas entregues', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.DELIVERED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      await expect(
        service.update(1, { notes: 'Alteração' }, 10),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar a edição de encomendas canceladas', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.CANCELLED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      await expect(
        service.update(1, { notes: 'Alteração' }, 10),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve permitir a transição de IN_PROGRESS para READY', async () => {
      const currentOrder = {
        id: 1,
        status: OrderStatus.IN_PROGRESS,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      }

      prismaMock.order.findUnique.mockResolvedValue(currentOrder)
      prismaMock.order.update.mockResolvedValue({
        ...currentOrder,
        status: OrderStatus.READY,
      })
      prismaMock.orderActivity.create.mockResolvedValue({})

      await expect(
        service.update(1, { status: OrderStatus.READY }, 10),
      ).resolves.toMatchObject({
        status: OrderStatus.READY,
      })

      expect(prismaMock.orderActivity.create).toHaveBeenCalledOnce()
    })

    it('deve permitir a transição de RECEIVED para CANCELLED', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.order.update.mockResolvedValue({
        id: 1,
        status: OrderStatus.CANCELLED,
      })
      prismaMock.orderActivity.create.mockResolvedValue({})

      await expect(
        service.update(1, { status: OrderStatus.CANCELLED }, 10),
      ).resolves.toMatchObject({
        status: OrderStatus.CANCELLED,
      })

      expect(prismaMock.orderActivity.create).toHaveBeenCalledOnce()
    })

    it('deve permitir a transição de IN_PROGRESS para CANCELLED', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.IN_PROGRESS,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.order.update.mockResolvedValue({
        id: 1,
        status: OrderStatus.CANCELLED,
      })
      prismaMock.orderActivity.create.mockResolvedValue({})

      await expect(
        service.update(1, { status: OrderStatus.CANCELLED }, 10),
      ).resolves.toMatchObject({
        status: OrderStatus.CANCELLED,
      })

      expect(prismaMock.orderActivity.create).toHaveBeenCalledOnce()
    })

    it('deve rejeitar a transição de READY para CANCELLED', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.READY,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      await expect(
        service.update(1, { status: OrderStatus.CANCELLED }, 10),
      ).rejects.toThrow(BadRequestException)

      expect(prismaMock.order.update).not.toHaveBeenCalled()
    })

    it('deve rejeitar transições de estado inválidas', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      await expect(
        service.update(1, { status: OrderStatus.DELIVERED }, 10),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve permitir a transição de RECEIVED para IN_PROGRESS', async () => {
      const currentOrder = {
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      }

      const updatedOrder = {
        ...currentOrder,
        status: OrderStatus.IN_PROGRESS,
      }

      prismaMock.order.findUnique.mockResolvedValue(currentOrder)
      prismaMock.order.update.mockResolvedValue(updatedOrder)
      prismaMock.orderActivity.create.mockResolvedValue({})

      await expect(
        service.update(1, { status: OrderStatus.IN_PROGRESS }, 10),
      ).resolves.toEqual(updatedOrder)

      expect(prismaMock.orderActivity.create).toHaveBeenCalledOnce()
    })

    it('deve rejeitar datas de entrega anteriores à data atual', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)

      await expect(
        service.update(1, { estimatedDeliveryAt: yesterday.toISOString() }, 10),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve permitir atribuir um funcionário ativo', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.employee.findUnique.mockResolvedValue({
        id: 20,
        name: 'Novo Funcionário',
        active: true,
      })

      prismaMock.order.update.mockResolvedValue({ id: 1 })
      prismaMock.orderActivity.create.mockResolvedValue({})

      await service.update(1, { employeeId: 20 }, 10)

      expect(prismaMock.orderActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            orderId: 1,
            employeeId: 10,
            action: 'EMPLOYEE_ASSIGNED',
          }),
        }),
      )
    })

    it('deve rejeitar a atribuição de um funcionário inativo', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.employee.findUnique.mockResolvedValue({
        id: 20,
        name: 'Funcionário Inativo',
        active: false,
      })

      await expect(service.update(1, { employeeId: 20 }, 10)).rejects.toThrow(
        BadRequestException,
      )

      expect(prismaMock.order.update).not.toHaveBeenCalled()
    })

    it('deve registar a alteração das observações', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: 'Observação antiga',
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.order.update.mockResolvedValue({ id: 1 })
      prismaMock.orderActivity.create.mockResolvedValue({})

      await service.update(1, { notes: 'Nova observação' }, 10)

      expect(prismaMock.orderActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            orderId: 1,
            employeeId: 10,
            action: 'NOTES_UPDATED',
          }),
        }),
      )
    })

    it('deve registar a alteração da data prevista de entrega', async () => {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)

      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.order.update.mockResolvedValue({ id: 1 })
      prismaMock.orderActivity.create.mockResolvedValue({})

      await service.update(
        1,
        { estimatedDeliveryAt: tomorrow.toISOString() },
        10,
      )

      expect(prismaMock.orderActivity.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            orderId: 1,
            employeeId: 10,
            action: 'DELIVERY_DATE_UPDATED',
          }),
        }),
      )
    })

    it('deve registar a data real quando a encomenda é entregue', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.READY,
        notes: null,
        employeeId: 10,
        estimatedDeliveryAt: null,
        orderActivities: [],
      })

      prismaMock.order.update.mockResolvedValue({
        id: 1,
        status: OrderStatus.DELIVERED,
      })

      prismaMock.orderActivity.create.mockResolvedValue({})

      await service.update(1, { status: OrderStatus.DELIVERED }, 10)

      const updateCall = prismaMock.order.update.mock.calls[0][0]

      expect(updateCall.data.deliveredAt).toBeInstanceOf(Date)
      expect(prismaMock.orderActivity.create).toHaveBeenCalledOnce()
    })
  })
})

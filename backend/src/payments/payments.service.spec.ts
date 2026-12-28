import { Test, TestingModule } from '@nestjs/testing'
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common'

import { Prisma, PaymentStatus, OrderStatus } from '@prisma/client'

import { PaymentsService } from './payments.service.js'
import { PrismaService } from '../prisma/prisma.service.js'

describe('PaymentsService', () => {
  let service: PaymentsService

  const prismaMock = {
    payment: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
    },
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile()

    service = module.get<PaymentsService>(PaymentsService)
  })

  describe('findAll', () => {
    it('deve devolver todos os pagamentos', async () => {
      const payments = [{ id: 1 }, { id: 2 }]

      prismaMock.payment.findMany.mockResolvedValue(payments)

      await expect(service.findAll()).resolves.toEqual(payments)

      expect(prismaMock.payment.findMany).toHaveBeenCalledOnce()

      expect(prismaMock.payment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: {
            order: {
              include: {
                customer: {
                  select: {
                    id: true,
                    name: true,
                    phone: true,
                    email: true,
                    address: true,
                    active: true,
                    createdAt: true,
                    updatedAt: true,
                  },
                },
                items: {
                  include: {
                    service: true,
                  },
                },
              },
            },
          },
        }),
      )
    })
  })

  describe('findOne', () => {
    it('deve devolver um pagamento pelo ID', async () => {
      const payment = {
        id: 1,
        amount: new Prisma.Decimal(25),
        status: PaymentStatus.PENDING,
      }

      prismaMock.payment.findUnique.mockResolvedValue(payment)

      await expect(service.findOne(1)).resolves.toEqual(payment)

      expect(prismaMock.payment.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          include: {
            order: {
              include: {
                customer: {
                  select: {
                    id: true,
                    name: true,
                    phone: true,
                    email: true,
                    address: true,
                    active: true,
                    createdAt: true,
                    updatedAt: true,
                  },
                },
                items: {
                  include: {
                    service: true,
                  },
                },
              },
            },
          },
        }),
      )
    })

    it('deve lançar NotFoundException quando o pagamento não existe', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(null)

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException)
    })
  })

  describe('create', () => {
    it('deve criar um pagamento com o total da encomenda', async () => {
      const order = {
        id: 1,
        total: new Prisma.Decimal(25),
        status: OrderStatus.RECEIVED,
        payment: null,
      }

      const createdPayment = {
        id: 10,
        orderId: 1,
        amount: new Prisma.Decimal(25),
        method: 'CASH',
        status: PaymentStatus.PENDING,
      }

      prismaMock.order.findUnique.mockResolvedValue(order)
      prismaMock.payment.create.mockResolvedValue(createdPayment)

      await expect(
        service.create({
          orderId: 1,
          method: 'CASH',
        }),
      ).resolves.toEqual(createdPayment)

      expect(prismaMock.payment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            orderId: 1,
            amount: order.total,
            method: 'CASH',
            status: PaymentStatus.PENDING,
          },
        }),
      )
    })

    it('deve rejeitar encomendas inexistentes', async () => {
      prismaMock.order.findUnique.mockResolvedValue(null)

      await expect(
        service.create({
          orderId: 999,
          method: 'CASH',
        }),
      ).rejects.toThrow(NotFoundException)

      expect(prismaMock.payment.create).not.toHaveBeenCalled()
    })

    it('deve rejeitar pagamentos de encomendas canceladas', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.CANCELLED,
        payment: null,
      })

      await expect(
        service.create({
          orderId: 1,
          method: 'CASH',
        }),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar pagamentos de encomendas entregues', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.DELIVERED,
        payment: null,
      })

      await expect(
        service.create({
          orderId: 1,
          method: 'CASH',
        }),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve impedir pagamentos duplicados para a mesma encomenda', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        status: OrderStatus.RECEIVED,
        payment: { id: 10 },
      })

      await expect(
        service.create({
          orderId: 1,
          method: 'CASH',
        }),
      ).rejects.toThrow(ConflictException)

      expect(prismaMock.payment.create).not.toHaveBeenCalled()
    })

    it('deve tratar conflitos P2002 da base de dados', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        total: new Prisma.Decimal(25),
        status: OrderStatus.RECEIVED,
        payment: null,
      })

      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        {
          code: 'P2002',
          clientVersion: '6.19.3',
        },
      )

      prismaMock.payment.create.mockRejectedValue(error)

      await expect(
        service.create({
          orderId: 1,
          method: 'CASH',
        }),
      ).rejects.toThrow(ConflictException)
    })

    it('deve propagar erros diferentes de P2002', async () => {
      prismaMock.order.findUnique.mockResolvedValue({
        id: 1,
        total: new Prisma.Decimal(25),
        status: OrderStatus.RECEIVED,
        payment: null,
      })

      const error = new Error('Erro inesperado')

      prismaMock.payment.create.mockRejectedValue(error)

      await expect(
        service.create({
          orderId: 1,
          method: 'CASH',
        }),
      ).rejects.toThrow('Erro inesperado')
    })
  })

  describe('update', () => {
    it('deve marcar um pagamento como efetuado', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PENDING,
      })

      prismaMock.payment.update.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PAID,
      })

      await expect(
        service.update(1, { status: PaymentStatus.PAID }),
      ).resolves.toEqual({
        id: 1,
        status: PaymentStatus.PAID,
      })

      expect(prismaMock.payment.update).toHaveBeenCalledOnce()
    })

    it('deve registar a data do pagamento quando é efetuado', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PENDING,
      })

      prismaMock.payment.update.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PAID,
      })

      await service.update(1, { status: PaymentStatus.PAID })

      const updateCall = prismaMock.payment.update.mock.calls[0][0]

      expect(updateCall.data.paidAt).toBeInstanceOf(Date)
    })

    it('deve rejeitar o reembolso de pagamentos pendentes', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PENDING,
      })

      await expect(
        service.update(1, { status: PaymentStatus.REFUNDED }),
      ).rejects.toThrow(BadRequestException)

      expect(prismaMock.payment.update).not.toHaveBeenCalled()
    })

    it('deve rejeitar alterações a pagamentos reembolsados', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.REFUNDED,
      })

      await expect(
        service.update(1, { status: PaymentStatus.PENDING }),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve impedir que um pagamento efetuado volte a pendente', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PAID,
      })

      await expect(
        service.update(1, { status: PaymentStatus.PENDING }),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve rejeitar a alteração para o mesmo estado', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PAID,
      })

      await expect(
        service.update(1, { status: PaymentStatus.PAID }),
      ).rejects.toThrow(BadRequestException)
    })

    it('deve permitir reembolsar um pagamento efetuado', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PAID,
      })

      prismaMock.payment.update.mockResolvedValue({
        id: 1,
        status: PaymentStatus.REFUNDED,
      })

      await expect(
        service.update(1, { status: PaymentStatus.REFUNDED }),
      ).resolves.toEqual({
        id: 1,
        status: PaymentStatus.REFUNDED,
      })
    })

    it('deve permitir atualizar um pagamento pendente para outro estado válido', async () => {
      prismaMock.payment.findUnique.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PENDING,
      })

      prismaMock.payment.update.mockResolvedValue({
        id: 1,
        status: PaymentStatus.PAID,
      })

      await service.update(1, { status: PaymentStatus.PAID })

      expect(prismaMock.payment.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: expect.objectContaining({
            status: PaymentStatus.PAID,
          }),
        }),
      )
    })

    it('deve propagar o erro quando o pagamento não existe', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(null)

      await expect(
        service.update(999, { status: PaymentStatus.PAID }),
      ).rejects.toThrow(NotFoundException)
    })
  })
})

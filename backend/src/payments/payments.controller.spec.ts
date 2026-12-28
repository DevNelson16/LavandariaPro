import { Test, TestingModule } from '@nestjs/testing'
import { PaymentsController } from './payments.controller.js'
import { PaymentsService } from './payments.service.js'
import { Reflector } from '@nestjs/core'
import { ROLES_KEY } from '../auth/decorators/roles.decorator.js'

describe('PaymentsController', () => {
  let controller: PaymentsController

  const paymentsService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        {
          provide: PaymentsService,
          useValue: paymentsService,
        },
      ],
    }).compile()

    controller = module.get<PaymentsController>(PaymentsController)
  })

  describe('findAll', () => {
    it('deve devolver a lista de pagamentos', async () => {
      const payments = [{ id: 1 }, { id: 2 }]

      paymentsService.findAll.mockResolvedValue(payments)

      await expect(controller.findAll()).resolves.toEqual(payments)
      expect(paymentsService.findAll).toHaveBeenCalledOnce()
    })

    it('deve propagar erros do service', async () => {
      const error = new Error('Erro ao listar pagamentos')

      paymentsService.findAll.mockRejectedValue(error)

      await expect(controller.findAll()).rejects.toThrow(error)
    })
  })

  describe('findOne', () => {
    it('deve devolver um pagamento pelo ID', async () => {
      const payment = { id: 10, amount: 25 }

      paymentsService.findOne.mockResolvedValue(payment)

      await expect(controller.findOne(10)).resolves.toEqual(payment)
      expect(paymentsService.findOne).toHaveBeenCalledWith(10)
    })

    it('deve propagar erros do service', async () => {
      const error = new Error('Pagamento não encontrado')

      paymentsService.findOne.mockRejectedValue(error)

      await expect(controller.findOne(10)).rejects.toThrow(error)
    })
  })

  describe('create', () => {
    it('deve criar um pagamento', async () => {
      const data = { orderId: 10, method: 'CASH' } as any
      const payment = { id: 1, amount: 25 }

      paymentsService.create.mockResolvedValue(payment)

      await expect(controller.create(data)).resolves.toEqual(payment)
      expect(paymentsService.create).toHaveBeenCalledWith(data)
    })

    it('deve propagar erros do service', async () => {
      const data = { orderId: 10, method: 'CASH' } as any
      const error = new Error('Erro ao criar pagamento')

      paymentsService.create.mockRejectedValue(error)

      await expect(controller.create(data)).rejects.toThrow(error)
    })
  })

  describe('update', () => {
    it('deve atualizar um pagamento', async () => {
      const data = { status: 'PAID' } as any
      const payment = { id: 10, status: 'PAID' }

      paymentsService.update.mockResolvedValue(payment)

      await expect(controller.update(10, data)).resolves.toEqual(payment)
      expect(paymentsService.update).toHaveBeenCalledWith(10, data)
    })

    it('deve propagar erros do service', async () => {
      const data = { status: 'REFUNDED' } as any
      const error = new Error('Erro ao atualizar pagamento')

      paymentsService.update.mockRejectedValue(error)

      await expect(controller.update(10, data)).rejects.toThrow(error)
    })
  })

  describe('permissões', () => {
    const reflector = new Reflector()

    it('deve permitir ADMIN e EMPLOYEE nas consultas', () => {
      const roles = reflector.get<string[]>(ROLES_KEY, PaymentsController)

      expect(roles).toEqual(['ADMIN', 'EMPLOYEE'])
    })

    it('deve permitir apenas ADMIN na criação de pagamentos', () => {
      const roles = reflector.get<string[]>(
        ROLES_KEY,
        Object.getOwnPropertyDescriptor(PaymentsController.prototype, 'create')
          ?.value,
      )

      expect(roles).toEqual(['ADMIN'])
    })

    it('deve permitir apenas ADMIN na atualização de pagamentos', () => {
      const roles = reflector.get<string[]>(
        ROLES_KEY,
        Object.getOwnPropertyDescriptor(PaymentsController.prototype, 'update')
          ?.value,
      )

      expect(roles).toEqual(['ADMIN'])
    })
  })
})

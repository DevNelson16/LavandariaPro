import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common'
import { createHash } from 'node:crypto'
import { Test, TestingModule } from '@nestjs/testing'

import { CustomersService } from './customers.service.js'
import { PrismaService } from '../prisma/prisma.service.js'

describe('CustomersService', () => {
  let service: CustomersService

  const mockPrismaService = {
    customer: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  }

  const safeCustomerSelect = {
    id: true,
    name: true,
    phone: true,
    email: true,
    address: true,
    active: true,
    createdAt: true,
    updatedAt: true,
  }

  const mockCustomer = {
    id: 1,
    name: 'Nelson Geovetty',
    phone: '912345678',
    email: 'nelson@email.com',
    address: 'Lisboa',
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CustomersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile()

    service = module.get<CustomersService>(CustomersService)
  })

  // FIND ALL

  describe('findAll', () => {
    it('deve listar apenas clientes ativos por ordem decrescente de criação', async () => {
      const customers = [mockCustomer]

      mockPrismaService.customer.findMany.mockResolvedValue(customers)

      const result = await service.findAll()

      expect(result).toEqual(customers)

      expect(mockPrismaService.customer.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
        },
        select: safeCustomerSelect,
        orderBy: {
          createdAt: 'desc',
        },
      })
    })

    it('não deve selecionar palavras-passe nem tokens de ativação', async () => {
      mockPrismaService.customer.findMany.mockResolvedValue([])

      await service.findAll()

      const query = mockPrismaService.customer.findMany.mock.calls[0][0]

      expect(query.select).not.toHaveProperty('password')
      expect(query.select).not.toHaveProperty('activationTokenHash')
      expect(query.select).not.toHaveProperty('activationTokenExpiresAt')
    })
  })

  // FIND ONE

  describe('findOne', () => {
    it('deve devolver um cliente ativo quando o ID existe', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)

      const result = await service.findOne(1)

      expect(result).toEqual(mockCustomer)

      expect(mockPrismaService.customer.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: safeCustomerSelect,
      })
    })

    it('deve lançar NotFoundException quando o cliente não existe', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(service.findOne(999)).rejects.toThrow(
        NotFoundException,
      )
    })

    it('deve lançar NotFoundException quando o cliente está inativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      await expect(service.findOne(1)).rejects.toThrow(
        NotFoundException,
      )
    })

    it('não deve selecionar dados sensíveis do cliente', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)

      await service.findOne(1)

      const query = mockPrismaService.customer.findUnique.mock.calls[0][0]

      expect(query.select).not.toHaveProperty('password')
      expect(query.select).not.toHaveProperty('activationTokenHash')
      expect(query.select).not.toHaveProperty('activationTokenExpiresAt')
    })
  })

  // CREATE

  describe('create', () => {
    const createData = {
      name: 'Nelson Geovetty',
      phone: '912345678',
      email: 'nelson@email.com',
      address: 'Lisboa',
    }

    it('deve criar um cliente quando o telefone e email não existem', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue(null)
      mockPrismaService.customer.create.mockResolvedValue(mockCustomer)

      const result = await service.create(createData)

      expect(result).toEqual(mockCustomer)

      expect(mockPrismaService.customer.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [
            { phone: createData.phone },
            { email: createData.email },
          ],
        },
      })

      expect(mockPrismaService.customer.create).toHaveBeenCalledWith({
        data: createData,
        select: safeCustomerSelect,
      })
    })

    it('deve lançar ConflictException quando o telefone já existe', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue(mockCustomer)

      await expect(service.create(createData)).rejects.toThrow(
        ConflictException,
      )

      expect(mockPrismaService.customer.create).not.toHaveBeenCalled()
    })

    it('deve lançar ConflictException quando o email já existe', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        ...mockCustomer,
        phone: '919999999',
      })

      await expect(service.create(createData)).rejects.toThrow(
        ConflictException,
      )

      expect(mockPrismaService.customer.create).not.toHaveBeenCalled()
    })

    it('deve permitir criar um cliente sem email', async () => {
      const data = {
        name: 'Carlos Mendes',
        phone: '923456789',
      }

      mockPrismaService.customer.findFirst.mockResolvedValue(null)
      mockPrismaService.customer.create.mockResolvedValue({
        ...mockCustomer,
        ...data,
        email: null,
      })

      const result = await service.create(data)

      expect(result.name).toBe(data.name)

      expect(mockPrismaService.customer.findFirst).toHaveBeenCalledWith({
        where: {
          OR: [{ phone: data.phone }],
        },
      })

      expect(mockPrismaService.customer.create).toHaveBeenCalledWith({
        data,
        select: safeCustomerSelect,
      })
    })
  })

  // UPDATE

  describe('update', () => {
    it('deve atualizar um cliente existente', async () => {
      const updateData = {
        name: 'Nelson Jaime',
        phone: '919876543',
      }

      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      mockPrismaService.customer.findFirst.mockResolvedValue(null)
      mockPrismaService.customer.update.mockResolvedValue({
        ...mockCustomer,
        ...updateData,
      })

      const result = await service.update(1, updateData)

      expect(result).toEqual({
        ...mockCustomer,
        ...updateData,
      })

      expect(mockPrismaService.customer.findFirst).toHaveBeenCalledWith({
        where: {
          id: { not: 1 },
          OR: [{ phone: updateData.phone }],
        },
      })

      expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateData,
        select: safeCustomerSelect,
      })
    })

    it('deve lançar NotFoundException quando o cliente não existe', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(
        service.update(999, { name: 'Novo nome' }),
      ).rejects.toThrow(NotFoundException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar NotFoundException quando o cliente está inativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      await expect(
        service.update(1, { name: 'Novo nome' }),
      ).rejects.toThrow(NotFoundException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar ConflictException quando o telefone pertence a outro cliente', async () => {
      const updateData = {
        phone: '923456789',
      }

      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      mockPrismaService.customer.findFirst.mockResolvedValue({
        ...mockCustomer,
        id: 2,
      })

      await expect(
        service.update(1, updateData),
      ).rejects.toThrow(ConflictException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar ConflictException quando o email pertence a outro cliente', async () => {
      const updateData = {
        email: 'outro@email.com',
      }

      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      mockPrismaService.customer.findFirst.mockResolvedValue({
        ...mockCustomer,
        id: 2,
      })

      await expect(
        service.update(1, updateData),
      ).rejects.toThrow(ConflictException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve atualizar os dados sem verificar duplicados quando não altera telefone nem email', async () => {
      const updateData = {
        name: 'Nelson Jaime',
      }

      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      mockPrismaService.customer.findFirst.mockResolvedValue(null)
      mockPrismaService.customer.update.mockResolvedValue({
        ...mockCustomer,
        ...updateData,
      })

      const result = await service.update(1, updateData)

      expect(result.name).toBe(updateData.name)

      expect(mockPrismaService.customer.findFirst).toHaveBeenCalledWith({
        where: {
          id: { not: 1 },
          OR: [],
        },
      })

      expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateData,
        select: safeCustomerSelect,
      })
    })
  })

  // REMOVE

  describe('remove', () => {
    it('deve desativar um cliente sem eliminar os seus dados', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      mockPrismaService.customer.update.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      const result = await service.remove(1)

      expect(result.active).toBe(false)

      expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          active: false,
        },
        select: safeCustomerSelect,
      })
    })

    it('deve lançar NotFoundException quando o cliente não existe', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(service.remove(999)).rejects.toThrow(
        NotFoundException,
      )

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })
  })

  // ACTIVATE

  describe('activate', () => {
    it('deve reativar um cliente inativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      mockPrismaService.customer.update.mockResolvedValue({
        ...mockCustomer,
        active: true,
      })

      const result = await service.activate(1)

      expect(result.active).toBe(true)

      expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          active: true,
        },
        select: safeCustomerSelect,
      })
    })

    it('deve lançar NotFoundException quando o cliente não existe', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(service.activate(999)).rejects.toThrow(
        NotFoundException,
      )

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar ConflictException quando o cliente já está ativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)

      await expect(service.activate(1)).rejects.toThrow(
        ConflictException,
      )

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })
  })

  // FIND INACTIVE

  describe('findInactive', () => {
    it('deve listar apenas clientes inativos por ordem decrescente de criação', async () => {
      const customers = [
        {
          ...mockCustomer,
          active: false,
        },
      ]

      mockPrismaService.customer.findMany.mockResolvedValue(customers)

      const result = await service.findInactive()

      expect(result).toEqual(customers)

      expect(mockPrismaService.customer.findMany).toHaveBeenCalledWith({
        where: {
          active: false,
        },
        select: safeCustomerSelect,
        orderBy: {
          createdAt: 'desc',
        },
      })
    })
  })

  // GENERATE ACTIVATION TOKEN

  describe('generateActivationToken', () => {
    it('deve gerar um token e guardar apenas o seu hash SHA256', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        id: 1,
        email: 'nelson@example.com',
        active: true,
        hasAccount: false,
      })

      mockPrismaService.customer.update.mockResolvedValue({})

      const before = Date.now()
      const result = await service.generateActivationToken(1)
      const after = Date.now()

      const expectedHash = createHash('sha256')
        .update(result.token)
        .digest('hex')

      expect(result.token).toMatch(/^[a-f0-9]{64}$/)

      expect(result.message).toBe('Token de ativação gerado.')

      expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(
        before + 30 * 60 * 1000,
      )

      expect(result.expiresAt.getTime()).toBeLessThanOrEqual(
        after + 30 * 60 * 1000,
      )

      expect(mockPrismaService.customer.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          activationTokenHash: expectedHash,
          activationTokenExpiresAt: result.expiresAt,
        },
      })
    })

    it('deve lançar NotFoundException quando o cliente não existe', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(
        service.generateActivationToken(999),
      ).rejects.toThrow(NotFoundException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar NotFoundException quando o cliente está inativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        id: 1,
        email: 'nelson@example.com',
        active: false,
        hasAccount: false,
      })

      await expect(
        service.generateActivationToken(1),
      ).rejects.toThrow(NotFoundException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar ForbiddenException quando o cliente não tem email', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        id: 1,
        email: null,
        active: true,
        hasAccount: false,
      })

      await expect(
        service.generateActivationToken(1),
      ).rejects.toThrow(ForbiddenException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })

    it('deve lançar ConflictException quando o cliente já tem conta', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        id: 1,
        email: 'nelson@example.com',
        active: true,
        hasAccount: true,
      })

      await expect(
        service.generateActivationToken(1),
      ).rejects.toThrow(ConflictException)

      expect(mockPrismaService.customer.update).not.toHaveBeenCalled()
    })
  })
})
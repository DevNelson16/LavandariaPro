import { beforeEach, describe, expect, it, vi } from 'vitest'
import { UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtStrategy } from './jwt.strategy.js'
import { PrismaService } from '../prisma/prisma.service.js'

describe('JwtStrategy', () => {
  let strategy: JwtStrategy

  const mockPrismaService = {
    customer: {
      findUnique: vi.fn(),
    },
    employee: {
      findUnique: vi.fn(),
    },
  }

  const mockConfigService = {
    getOrThrow: vi.fn().mockReturnValue('test-secret'),
  }

  const mockCustomer = {
    id: 10,
    name: 'Cliente Teste',
    email: 'cliente@example.com',
    active: true,
    hasAccount: true,
  }

  const mockEmployee = {
    id: 1,
    name: 'Administrador',
    email: 'admin@example.com',
    role: 'ADMIN',
    active: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()

    strategy = new JwtStrategy(
      mockConfigService as unknown as ConfigService,
      mockPrismaService as unknown as PrismaService,
    )
  })

  describe('validate - clientes', () => {
    it('deve autenticar um cliente ativo com conta', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)

      const result = await strategy.validate({
        sub: 10,
        type: 'customer',
      })

      expect(result).toEqual({
        id: 10,
        name: 'Cliente Teste',
        email: 'cliente@example.com',
        role: 'CUSTOMER',
        type: 'customer',
      })
    })

    it('deve rejeitar um cliente inexistente', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(
        strategy.validate({
          sub: 10,
          type: 'customer',
        }),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve rejeitar um cliente inativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      await expect(
        strategy.validate({
          sub: 10,
          type: 'customer',
        }),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve rejeitar um cliente sem conta ativada', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        hasAccount: false,
      })

      await expect(
        strategy.validate({
          sub: 10,
          type: 'customer',
        }),
      ).rejects.toThrow(UnauthorizedException)
    })
  })

  describe('validate - funcionários', () => {
    it('deve autenticar um funcionário ativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee)

      const result = await strategy.validate({
        sub: 1,
      })

      expect(result).toEqual({
        id: 1,
        name: 'Administrador',
        email: 'admin@example.com',
        role: 'ADMIN',
        type: 'employee',
      })
    })

    it('deve rejeitar um funcionário inexistente', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null)

      await expect(
        strategy.validate({
          sub: 1,
        }),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve rejeitar um funcionário inativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        active: false,
      })

      await expect(
        strategy.validate({
          sub: 1,
        }),
      ).rejects.toThrow(UnauthorizedException)
    })
  })
})
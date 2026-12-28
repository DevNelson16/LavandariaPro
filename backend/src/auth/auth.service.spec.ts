import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Test, TestingModule } from '@nestjs/testing'
import { UnauthorizedException } from '@nestjs/common'
import { createHash } from 'node:crypto'
import { AuthService } from './auth.service.js'
import { PrismaService } from '../prisma/prisma.service.js'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'

vi.mock('bcryptjs', () => ({
  compare: vi.fn(),
  hash: vi.fn(),
}))

describe('AuthService', () => {
  let service: AuthService

  const mockPrismaService = {
    employee: {
      findUnique: vi.fn(),
    },
    customer: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
  }

  const mockJwtService = {
    signAsync: vi.fn(),
  }

  const mockEmployee = {
    id: 1,
    name: 'Nelson Geovetty',
    email: 'nelson@lavandariapro.pt',
    password: 'hashedPassword',
    role: 'ADMIN',
    active: true,
  }

  const mockCustomer = {
    id: 10,
    name: 'Cliente Teste',
    email: 'cliente@example.com',
    password: 'hashedPassword',
    role: 'CUSTOMER',
    active: true,
    hasAccount: true,
  }

  const loginData = {
    email: 'nelson@lavandariapro.pt',
    password: 'Password123!',
  }

  const customerLoginData = {
    email: 'cliente@example.com',
    password: 'Password123!',
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile()

    service = module.get<AuthService>(AuthService)
  })

  describe('validateEmployee', () => {
    it('deve validar um funcionário com credenciais corretas', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee)
      vi.mocked(bcrypt.compare).mockImplementation(async () => true)

      const result = await service.validateEmployee(loginData)

      expect(result).toEqual({
        id: 1,
        name: 'Nelson Geovetty',
        email: 'nelson@lavandariapro.pt',
        role: 'ADMIN',
      })

      expect(result).not.toHaveProperty('password')
    })

    it('deve rejeitar um email inexistente', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null)

      await expect(
        service.validateEmployee(loginData),
      ).rejects.toThrow(UnauthorizedException)

      expect(bcrypt.compare).not.toHaveBeenCalled()
    })

    it('deve rejeitar um funcionário inativo', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue({
        ...mockEmployee,
        active: false,
      })

      await expect(
        service.validateEmployee(loginData),
      ).rejects.toThrow(UnauthorizedException)

      expect(bcrypt.compare).not.toHaveBeenCalled()
    })

    it('deve rejeitar uma password incorreta', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee)
      vi.mocked(bcrypt.compare).mockImplementation(async () => false)

      await expect(
        service.validateEmployee(loginData),
      ).rejects.toThrow(UnauthorizedException)
    })
  })

  describe('login', () => {
    it('deve autenticar o funcionário e devolver um JWT', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(mockEmployee)
      vi.mocked(bcrypt.compare).mockImplementation(async () => true)
      mockJwtService.signAsync.mockResolvedValue('employee-jwt')

      const result = await service.login(loginData)

      expect(result.access_token).toBe('employee-jwt')
      expect(result.employee).not.toHaveProperty('password')

      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: mockEmployee.id,
        email: mockEmployee.email,
        role: mockEmployee.role,
      })
    })

    it('não deve gerar JWT com credenciais inválidas', async () => {
      mockPrismaService.employee.findUnique.mockResolvedValue(null)

      await expect(
        service.login(loginData),
      ).rejects.toThrow(UnauthorizedException)

      expect(mockJwtService.signAsync).not.toHaveBeenCalled()
    })
  })

  describe('validateCustomer', () => {
    it('deve validar um cliente com credenciais corretas', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      vi.mocked(bcrypt.compare).mockImplementation(async () => true)

      const result = await service.validateCustomer(customerLoginData)

      expect(result).toEqual({
        id: 10,
        name: 'Cliente Teste',
        email: 'cliente@example.com',
        role: 'CUSTOMER',
      })

      expect(result).not.toHaveProperty('password')
    })

    it('deve rejeitar um cliente inexistente', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(
        service.validateCustomer(customerLoginData),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve rejeitar um cliente inativo', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        active: false,
      })

      await expect(
        service.validateCustomer(customerLoginData),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve rejeitar um cliente sem conta ativada', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        hasAccount: false,
      })

      await expect(
        service.validateCustomer(customerLoginData),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('deve rejeitar um cliente sem password', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue({
        ...mockCustomer,
        password: null,
      })

      await expect(
        service.validateCustomer(customerLoginData),
      ).rejects.toThrow(UnauthorizedException)

      expect(bcrypt.compare).not.toHaveBeenCalled()
    })

    it('deve rejeitar uma password incorreta', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      vi.mocked(bcrypt.compare).mockImplementation(async () => false)

      await expect(
        service.validateCustomer(customerLoginData),
      ).rejects.toThrow(UnauthorizedException)
    })
  })

  describe('loginCustomer', () => {
    it('deve autenticar o cliente e gerar um JWT específico', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(mockCustomer)
      vi.mocked(bcrypt.compare).mockImplementation(async () => true)
      mockJwtService.signAsync.mockResolvedValue('customer-jwt')

      const result = await service.loginCustomer(customerLoginData)

      expect(result.access_token).toBe('customer-jwt')
      expect(result.customer).not.toHaveProperty('password')

      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: mockCustomer.id,
        email: mockCustomer.email,
        role: 'CUSTOMER',
        type: 'customer',
      })
    })

    it('não deve gerar JWT com credenciais inválidas', async () => {
      mockPrismaService.customer.findUnique.mockResolvedValue(null)

      await expect(
        service.loginCustomer(customerLoginData),
      ).rejects.toThrow(UnauthorizedException)

      expect(mockJwtService.signAsync).not.toHaveBeenCalled()
    })
  })

  describe('activateCustomer', () => {
    const token = 'a'.repeat(64)
    const password = 'SecurePassword123!'

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    const activationData = {
      token,
      password,
    }

    it('deve ativar uma conta com token válido', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 10,
      })

      vi.mocked(bcrypt.hash).mockResolvedValue('newHashedPassword' as never)

      mockPrismaService.customer.updateMany.mockResolvedValue({
        count: 1,
      })

      const result = await service.activateCustomer(activationData)

      expect(result).toEqual({
        message: 'Conta ativada com sucesso. Já pode iniciar sessão.',
      })

      expect(bcrypt.hash).toHaveBeenCalledWith(password, 12)

      expect(mockPrismaService.customer.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: 10,
            activationTokenHash: tokenHash,
            active: true,
            hasAccount: false,
          }),
          data: {
            password: 'newHashedPassword',
            hasAccount: true,
            activationTokenHash: null,
            activationTokenExpiresAt: null,
          },
        }),
      )
    })

    it('deve rejeitar um token inválido ou expirado', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue(null)

      await expect(
        service.activateCustomer(activationData),
      ).rejects.toThrow(UnauthorizedException)

      expect(bcrypt.hash).not.toHaveBeenCalled()
      expect(mockPrismaService.customer.updateMany).not.toHaveBeenCalled()
    })

    it('deve rejeitar a reutilização de um token', async () => {
      mockPrismaService.customer.findFirst.mockResolvedValue({
        id: 10,
      })

      vi.mocked(bcrypt.hash).mockResolvedValue('newHashedPassword' as never)

      mockPrismaService.customer.updateMany.mockResolvedValue({
        count: 0,
      })

      await expect(
        service.activateCustomer(activationData),
      ).rejects.toThrow(UnauthorizedException)
    })
  })
})
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service.js'
import { LoginDto } from './dto/login.dto.js'
import { ActivateCustomerDto } from './dto/activate-customer.dto.js'
import * as bcrypt from 'bcryptjs'
import { JwtService } from '@nestjs/jwt'
import { createHash } from 'node:crypto'

@Injectable()
export class AuthService {
  constructor (
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateEmployee (loginDto: LoginDto) {
    const employee = await this.prisma.employee.findUnique({
      where: {
        email: loginDto.email,
      },
    })

    if (!employee || !employee.active) {
      throw new UnauthorizedException('Credenciais inválidas.')
    }

    const passwordIsValid = await bcrypt.compare(
      loginDto.password,
      employee.password,
    )

    if (!passwordIsValid) {
      throw new UnauthorizedException('Credenciais inválidas.')
    }

    return {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
    }
  }

  async login (loginDto: LoginDto) {
    const employee = await this.validateEmployee(loginDto)

    const payload = {
      sub: employee.id,
      email: employee.email,
      role: employee.role,
    }

    return {
      access_token: await this.jwtService.signAsync(payload),
      employee,
    }
  }

  async validateCustomer (loginDto: LoginDto) {
    const customer = await this.prisma.customer.findUnique({
      where: {
        email: loginDto.email,
      },
    })

    if (
      !customer ||
      !customer.active ||
      !customer.hasAccount ||
      !customer.password
    ) {
      throw new UnauthorizedException('Credenciais inválidas.')
    }

    const passwordIsValid = await bcrypt.compare(
      loginDto.password,
      customer.password,
    )

    if (!passwordIsValid) {
      throw new UnauthorizedException('Credenciais inválidas.')
    }

    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      role: 'CUSTOMER' as const,
    }
  }

  async loginCustomer (loginDto: LoginDto) {
    const customer = await this.validateCustomer(loginDto)

    const payload = {
      sub: customer.id,
      email: customer.email,
      role: customer.role,
      type: 'customer' as const,
    }

    return {
      access_token: await this.jwtService.signAsync(payload),
      customer,
    }
  }

  async activateCustomer (dto: ActivateCustomerDto) {
    const tokenHash = createHash('sha256')
      .update(dto.token)
      .digest('hex')

    const now = new Date()

    const customer = await this.prisma.customer.findFirst({
      where: {
        activationTokenHash: tokenHash,
        activationTokenExpiresAt: {
          gt: now,
        },
        active: true,
        hasAccount: false,
      },
      select: {
        id: true,
      },
    })

    if (!customer) {
      throw new UnauthorizedException(
        'Token inválido, expirado ou já utilizado.',
      )
    }

    const hashedPassword = await bcrypt.hash(dto.password, 12)

    const result = await this.prisma.customer.updateMany({
      where: {
        id: customer.id,
        activationTokenHash: tokenHash,
        activationTokenExpiresAt: {
          gt: now,
        },
        active: true,
        hasAccount: false,
      },
      data: {
        password: hashedPassword,
        hasAccount: true,
        activationTokenHash: null,
        activationTokenExpiresAt: null,
      },
    })

    if (result.count !== 1) {
      throw new UnauthorizedException(
        'Token inválido, expirado ou já utilizado.',
      )
    }

    return {
      message: 'Conta ativada com sucesso. Já pode iniciar sessão.',
    }
  }
}
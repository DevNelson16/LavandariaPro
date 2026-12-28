import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ExtractJwt, Strategy } from 'passport-jwt'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service.js'

interface JwtPayload {
  sub: number
  type?: 'employee' | 'customer'
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor (configService: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    })
  }

  async validate (payload: JwtPayload) {
    // AUTENTICAÇÃO DE CLIENTES
    if (payload.type === 'customer') {
      const customer = await this.prisma.customer.findUnique({
        where: { id: payload.sub },
        select: {
          id: true,
          name: true,
          email: true,
          active: true,
          hasAccount: true,
        },
      })

      if (!customer || !customer.active || !customer.hasAccount) {
        throw new UnauthorizedException(
          'Conta de cliente não encontrada ou inativa.',
        )
      }

      return {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: 'CUSTOMER' as const,
        type: 'customer' as const,
      }
    }

    // AUTENTICAÇÃO DE FUNCIONÁRIOS
    const employee = await this.prisma.employee.findUnique({
      where: { id: payload.sub },
    })

    if (!employee || !employee.active) {
      throw new UnauthorizedException(
        'Funcionário não encontrado ou inativo.',
      )
    }

    return {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      role: employee.role,
      type: 'employee' as const,
    }
  }
}
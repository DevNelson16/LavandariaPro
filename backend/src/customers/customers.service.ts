import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'

import { randomBytes, createHash } from 'node:crypto'
import { PrismaService } from '../prisma/prisma.service.js'
import { CreateCustomerDto } from './dto/create-customer.dto.js'
import { UpdateCustomerDto } from './dto/update-customer.dto.js'

// CAMPOS PERMITIDOS NAS RESPOSTAS DA API
const customerSafeSelect = {
  id: true,
  name: true,
  phone: true,
  email: true,
  address: true,
  active: true,
  createdAt: true,
  updatedAt: true,
} as const

@Injectable()
export class CustomersService {
  constructor (private readonly prisma: PrismaService) {}

  // LISTAR TODOS OS CLIENTES
  async findAll () {
    return this.prisma.customer.findMany({
      where: {
        active: true,
      },
      select: customerSafeSelect,
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  // PROCURAR CLIENTE POR ID
  async findOne (id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      select: customerSafeSelect,
    })

    if (!customer || !customer.active) {
      throw new NotFoundException('Cliente não encontrado.')
    }

    return customer
  }

  // CRIAR CLIENTE
  async create (data: CreateCustomerDto) {
    const existingCustomer = await this.prisma.customer.findFirst({
      where: {
        OR: [
          { phone: data.phone },
          ...(data.email ? [{ email: data.email }] : []),
        ],
      },
    })

    if (existingCustomer) {
      throw new ConflictException(
        'Já existe um cliente com este telefone ou email.',
      )
    }

    return this.prisma.customer.create({
      data,
      select: customerSafeSelect,
    })
  }

  // ATUALIZAR CLIENTE
  async update (id: number, data: UpdateCustomerDto) {
    await this.findOne(id)

    const existingCustomer = await this.prisma.customer.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(data.phone ? [{ phone: data.phone }] : []),
          ...(data.email ? [{ email: data.email }] : []),
        ],
      },
    })

    if (existingCustomer) {
      throw new ConflictException(
        'O telefone ou email já pertence a outro cliente.',
      )
    }

    return this.prisma.customer.update({
      where: { id },
      data,
      select: customerSafeSelect,
    })
  }

  // GERAR TOKEN DE ATIVAÇÃO
  async generateActivationToken (id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        active: true,
        hasAccount: true,
      },
    })

    if (!customer || !customer.active) {
      throw new NotFoundException('Cliente não encontrado.')
    }

    if (!customer.email) {
      throw new ForbiddenException(
        'O cliente precisa de ter um email registado.',
      )
    }

    if (customer.hasAccount) {
      throw new ConflictException(
        'Este cliente já tem uma conta ativa.',
      )
    }

    const token = randomBytes(32).toString('hex')

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex')

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000)

    await this.prisma.customer.update({
      where: { id },
      data: {
        activationTokenHash: tokenHash,
        activationTokenExpiresAt: expiresAt,
      },
    })

    return {
      message: 'Token de ativação gerado.',
      token,
      expiresAt,
    }
  }

  // ELIMINAR CLIENTE (DESATIVAR)
  async remove (id: number) {
    await this.findOne(id)

    return this.prisma.customer.update({
      where: { id },
      data: {
        active: false,
      },
      select: customerSafeSelect,
    })
  }

  // REATIVAR CLIENTE
  async activate (id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      select: {
        id: true,
        active: true,
      },
    })

    if (!customer) {
      throw new NotFoundException('Cliente não encontrado.')
    }

    if (customer.active) {
      throw new ConflictException('Este cliente já está ativo.')
    }

    return this.prisma.customer.update({
      where: { id },
      data: {
        active: true,
      },
      select: customerSafeSelect,
    })
  }

  // LISTAR CLIENTES INATIVOS
  async findInactive () {
    return this.prisma.customer.findMany({
      where: {
        active: false,
      },
      select: customerSafeSelect,
      orderBy: {
        createdAt: 'desc',
      },
    })
  }
}
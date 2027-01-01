import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common'

import { Prisma, OrderStatus } from '@prisma/client'

import { PrismaService } from '../prisma/prisma.service.js'
import { CreateOrderDto } from './dto/create-order.dto.js'
import { UpdateOrderDto } from './dto/update-order.dto.js'

@Injectable()
export class OrdersService {
  constructor (private readonly prisma: PrismaService) {}

  // LISTAR ENCOMENDAS
  async findAll () {
    return this.prisma.order.findMany({
      include: {
        customer: true,
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          include: {
            service: true,
          },
        },
        payment: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  // CONSULTAR APENAS AS ENCOMENDAS DO CLIENTE AUTENTICADO
  async findByCustomerId (customerId: number) {
    return this.prisma.order.findMany({
      where: {
        customerId,
      },
      select: {
        id: true,
        status: true,
        total: true,
        receivedAt: true,
        estimatedDeliveryAt: true,
        deliveredAt: true,
        createdAt: true,
        updatedAt: true,

        items: {
          select: {
            id: true,
            quantity: true,
            unitPrice: true,
            subtotal: true,
            service: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },

        payment: {
          select: {
            amount: true,
            method: true,
            status: true,
            paidAt: true,
            createdAt: true,
          },
        },

        orderActivities: {
          select: {
            id: true,
            action: true,
            description: true,
            createdAt: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })
  }

  // CONSULTAR ENCOMENDA POR ID
  async findOne (id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        customer: true,
        employee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        items: {
          include: {
            service: true,
          },
        },
        payment: true,
        orderActivities: {
          include: {
            employee: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    })

    if (!order) {
      throw new NotFoundException('Encomenda não encontrada.')
    }

    const { orderActivities, ...orderData } = order

    return {
      ...orderData,
      activities: orderActivities,
    }
  }

  // CRIAR ENCOMENDA
  async create (
    data: CreateOrderDto,
    requesterId: number,
    requesterRole: string,
  ) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: data.customerId },
    })

    if (!customer || !customer.active) {
      throw new NotFoundException('Cliente não encontrado ou inativo.')
    }

    // VALIDAR DATA PREVISTA DE ENTREGA
    if (data.estimatedDeliveryAt) {
      const deliveryDate = data.estimatedDeliveryAt.slice(0, 10)

      const today = new Date()

      const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0'),
      ].join('-')

      if (deliveryDate < todayString) {
        throw new BadRequestException(
          'A data de entrega não pode ser anterior à data atual.',
        )
      }
    }

    // DEFINIR FUNCIONÁRIO RESPONSÁVEL
    const employeeId = requesterRole === 'ADMIN' ? data.employeeId : requesterId

    // VERIFICAR FUNCIONÁRIO
    if (employeeId !== undefined) {
      const employee = await this.prisma.employee.findUnique({
        where: { id: employeeId },
      })

      if (!employee || !employee.active) {
        throw new BadRequestException('Funcionário não encontrado ou inativo.')
      }
    }

    // PROCURAR SERVIÇOS ATIVOS
    const serviceIds = [...new Set(data.items.map(item => item.serviceId))]

    const services = await this.prisma.service.findMany({
      where: {
        id: { in: serviceIds },
        active: true,
      },
    })

    if (services.length !== serviceIds.length) {
      throw new BadRequestException(
        'Um ou mais serviços não existem ou estão inativos.',
      )
    }

    // CALCULAR TOTAL
    const serviceMap = new Map(services.map(service => [service.id, service]))

    let total = new Prisma.Decimal(0)

    const orderItems = data.items.map(item => {
      const service = serviceMap.get(item.serviceId)!
      const subtotal = service.price.mul(item.quantity)

      total = total.add(subtotal)

      return {
        serviceId: item.serviceId,
        serviceName: service.name,
        quantity: item.quantity,
        unitPrice: service.price,
        subtotal,
      }
    })

    // CRIAR ENCOMENDA, ARTIGOS E REGISTAR HISTÓRICO
    return this.prisma.$transaction(async tx => {
      const order = await tx.order.create({
        data: {
          customerId: data.customerId,
          employeeId,
          estimatedDeliveryAt: data.estimatedDeliveryAt
            ? new Date(data.estimatedDeliveryAt)
            : undefined,
          notes: data.notes,
          total,
          items: {
            create: orderItems,
          },
        },
        include: {
          customer: true,
          employee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          items: {
            include: {
              service: true,
            },
          },
        },
      })

      await tx.orderActivity.create({
        data: {
          orderId: order.id,
          employeeId: requesterId,
          action: 'ORDER_CREATED',
          description: 'Encomenda criada.',
        },
      })

      return order
    })
  }

  // ATUALIZAR ENCOMENDA
  async update (id: number, data: UpdateOrderDto, requesterId: number) {
    const currentOrder = await this.findOne(id)

    // BLOQUEAR EDIÇÃO DE ENCOMENDAS FINALIZADAS
    if (
      currentOrder.status === OrderStatus.DELIVERED ||
      currentOrder.status === OrderStatus.CANCELLED
    ) {
      throw new BadRequestException(
        'Não é possível editar uma encomenda entregue ou cancelada.',
      )
    }

    // VALIDAR TRANSIÇÃO DE ESTADO
    if (data.status !== undefined && data.status !== currentOrder.status) {
      const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
        RECEIVED: [OrderStatus.IN_PROGRESS, OrderStatus.CANCELLED],
        IN_PROGRESS: [OrderStatus.READY, OrderStatus.CANCELLED],
        READY: [OrderStatus.DELIVERED],
        DELIVERED: [],
        CANCELLED: [],
      }

      if (!allowedTransitions[currentOrder.status].includes(data.status)) {
        throw new BadRequestException(
          `Não é permitido alterar de ${currentOrder.status} para ${data.status}.`,
        )
      }
    }

    // VALIDAR DATA PREVISTA DE ENTREGA
    if (data.estimatedDeliveryAt !== undefined) {
      const deliveryDate = data.estimatedDeliveryAt.slice(0, 10)

      const today = new Date()

      const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, '0'),
        String(today.getDate()).padStart(2, '0'),
      ].join('-')

      if (deliveryDate < todayString) {
        throw new BadRequestException(
          'A data de entrega não pode ser anterior à data atual.',
        )
      }
    }

    // VERIFICAR FUNCIONÁRIO
    let assignedEmployeeName = ''

    if (data.employeeId !== undefined) {
      const employee = await this.prisma.employee.findUnique({
        where: { id: data.employeeId },
      })

      if (!employee || !employee.active) {
        throw new BadRequestException('Funcionário não encontrado ou inativo.')
      }

      assignedEmployeeName = employee.name
    }

    // PREPARAR DADOS
    const updateData: Prisma.OrderUpdateInput = {
      ...(data.status !== undefined && { status: data.status }),
      ...(data.notes !== undefined && { notes: data.notes }),
      ...(data.estimatedDeliveryAt !== undefined && {
        estimatedDeliveryAt: new Date(data.estimatedDeliveryAt),
      }),
      ...(data.employeeId !== undefined && {
        employee: {
          connect: { id: data.employeeId },
        },
      }),
    }

    // REGISTAR DATA REAL DE ENTREGA
    if (data.status === OrderStatus.DELIVERED) {
      updateData.deliveredAt = new Date()
    } else if (data.status !== undefined) {
      updateData.deliveredAt = null
    }

    // ATUALIZAR ENCOMENDA E REGISTAR HISTÓRICO
    return this.prisma.$transaction(async tx => {
      const order = await tx.order.update({
        where: { id },
        data: updateData,
        include: {
          customer: true,
          employee: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          items: {
            include: {
              service: true,
            },
          },
          payment: true,
        },
      })

      // REGISTAR ALTERAÇÃO DE ESTADO
      if (data.status !== undefined && data.status !== currentOrder.status) {
        await tx.orderActivity.create({
          data: {
            orderId: id,
            employeeId: requesterId,
            action: 'STATUS_CHANGED',
            description: `Estado alterado de ${currentOrder.status} para ${data.status}.`,
          },
        })
      }

      // REGISTAR ALTERAÇÃO DAS OBSERVAÇÕES
      if (data.notes !== undefined && data.notes !== currentOrder.notes) {
        await tx.orderActivity.create({
          data: {
            orderId: id,
            employeeId: requesterId,
            action: 'NOTES_UPDATED',
            description: 'Observações da encomenda atualizadas.',
          },
        })
      }

      // REGISTAR ATRIBUIÇÃO DE FUNCIONÁRIO
      if (
        data.employeeId !== undefined &&
        data.employeeId !== currentOrder.employeeId
      ) {
        await tx.orderActivity.create({
          data: {
            orderId: id,
            employeeId: requesterId,
            action: 'EMPLOYEE_ASSIGNED',
            description: `Funcionário responsável atribuído a ${assignedEmployeeName}.`,
          },
        })
      }

      // REGISTAR ALTERAÇÃO DA DATA DE ENTREGA
      if (
        data.estimatedDeliveryAt !== undefined &&
        new Date(data.estimatedDeliveryAt).getTime() !==
          currentOrder.estimatedDeliveryAt?.getTime()
      ) {
        await tx.orderActivity.create({
          data: {
            orderId: id,
            employeeId: requesterId,
            action: 'DELIVERY_DATE_UPDATED',
            description: 'Data prevista de entrega atualizada.',
          },
        })
      }

      return order
    })
  }
}

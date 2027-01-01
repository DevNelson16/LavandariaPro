import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  EmployeeRole,
  OrderStatus,
  OrderActivityAction,
  PickupRequestStatus,
  PickupRequestType,
  Prisma,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePickupRequestDto } from './dto/create-pickup-request.dto.js';

@Injectable()
export class PickupRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  // SUBMISSÃO PÚBLICA
  async create(data: CreatePickupRequestDto) {
    this.validateRequest(data);

    const serviceIds = [...new Set(data.items.map((item) => item.serviceId))];

    const services = await this.prisma.service.findMany({
      where: {
        id: { in: serviceIds },
        active: true,
      },
    });

    if (services.length !== serviceIds.length) {
      throw new BadRequestException(
        'Um ou mais serviços selecionados não existem ou estão inativos.',
      );
    }

    const serviceMap = new Map(
      services.map((service) => [service.id, service]),
    );

    const items = data.items.map((item) => {
      const service = serviceMap.get(item.serviceId);

      if (!service) {
        throw new BadRequestException('Serviço inválido.');
      }

      const unitPrice = new Prisma.Decimal(service.price);
      const subtotal = unitPrice.mul(item.quantity);

      return {
        serviceId: item.serviceId,
        serviceName: service.name,
        quantity: item.quantity,
        unitPrice,
        subtotal,
      };
    });

    return this.prisma.pickupRequest.create({
      data: {
        customerName: data.customerName,
        phone: data.phone,
        email: data.email,
        pickupAddress: data.pickupAddress,
        deliveryAddress: data.deliveryAddress,
        pickupDate: data.pickupDate ? new Date(data.pickupDate) : null,
        pickupTime: data.pickupTime,
        deliveryDate: data.deliveryDate
          ? new Date(data.deliveryDate)
          : null,
        deliveryTime: data.deliveryTime,
        requestType: data.requestType,
        notes: data.notes,
        status: PickupRequestStatus.PENDING,
        items: {
          create: items,
        },
      },
      include: {
        items: {
          include: {
            service: true,
          },
        },
      },
    });
  }

  // CONSULTAR TODOS OS PEDIDOS
  async findAll() {
    return this.prisma.pickupRequest.findMany({
      include: {
        items: {
          include: {
            service: true,
          },
        },
        order: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // CONSULTAR UM PEDIDO
  async findOne(id: number) {
    const request = await this.prisma.pickupRequest.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            service: true,
          },
        },
        order: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Pedido de recolha não encontrado.');
    }

    return request;
  }

  // APROVAR OU REJEITAR
  async updateStatus(id: number, status: PickupRequestStatus) {
    if (
      status !== PickupRequestStatus.APPROVED &&
      status !== PickupRequestStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Só é possível aprovar ou rejeitar um pedido.',
      );
    }

    const request = await this.prisma.pickupRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException('Pedido de recolha não encontrado.');
    }

    if (request.status !== PickupRequestStatus.PENDING) {
      throw new ConflictException(
        'Só é possível alterar pedidos que estejam pendentes.',
      );
    }

    const result = await this.prisma.pickupRequest.updateMany({
      where: {
        id,
        status: PickupRequestStatus.PENDING,
      },
      data: { status },
    });

    if (result.count === 0) {
      throw new ConflictException(
        'O estado do pedido foi alterado por outro utilizador.',
      );
    }

    return this.findOne(id);
  }

  // CONVERTER PEDIDO APROVADO EM ENCOMENDA
  async convert(id: number, adminId: number) {
    return this.prisma.$transaction(async (transaction) => {
      const request = await transaction.pickupRequest.findUnique({
        where: { id },
        include: {
          items: true,
        },
      });

      if (!request) {
        throw new NotFoundException('Pedido de recolha não encontrado.');
      }

      if (request.status !== PickupRequestStatus.APPROVED) {
        throw new BadRequestException(
          'Só é possível converter pedidos aprovados.',
        );
      }

      if (request.orderId !== null) {
        throw new ConflictException(
          'Este pedido já foi convertido numa encomenda.',
        );
      }

      const admin = await transaction.employee.findUnique({
        where: { id: adminId },
      });

      if (!admin || admin.role !== EmployeeRole.ADMIN || !admin.active) {
        throw new BadRequestException(
          'O administrador responsável pela conversão não é válido.',
        );
      }

      // PROCURAR OU CRIAR CLIENTE
      let customer = await transaction.customer.findUnique({
        where: { phone: request.phone },
      });

      if (customer) {
        if (request.email && customer.email !== request.email) {
          const existingEmail = await transaction.customer.findUnique({
            where: { email: request.email },
          });

          if (existingEmail && existingEmail.id !== customer.id) {
            throw new ConflictException(
              'O email indicado já pertence a outro cliente.',
            );
          }
        }
      } else {
        if (request.email) {
          const existingEmail = await transaction.customer.findUnique({
            where: { email: request.email },
          });

          if (existingEmail) {
            throw new ConflictException(
              'O email indicado já pertence a outro cliente.',
            );
          }
        }

        customer = await transaction.customer.create({
          data: {
            name: request.customerName,
            phone: request.phone,
            email: request.email,
            address:
              request.pickupAddress ?? request.deliveryAddress ?? null,
          },
        });
      }

      if (!customer.active) {
        throw new BadRequestException(
          'O cliente associado a este pedido está inativo.',
        );
      }

      if (request.items.length === 0) {
        throw new BadRequestException(
          'Não é possível converter um pedido sem serviços.',
        );
      }

      // CALCULAR TOTAL COM OS PREÇOS ORIGINAIS
      const total = request.items.reduce(
        (sum, item) => sum.add(item.subtotal),
        new Prisma.Decimal(0),
      );

      // CRIAR ENCOMENDA PRESERVANDO OS DADOS HISTÓRICOS
      const order = await transaction.order.create({
        data: {
          customerId: customer.id,
          employeeId: adminId,
          status: OrderStatus.RECEIVED,
          total,
          estimatedDeliveryAt: request.deliveryDate,
          notes: request.notes
            ? `Pedido público #${request.id}. ${request.notes}`
            : `Criada a partir do pedido público #${request.id}.`,
          items: {
            create: request.items.map((item) => ({
              serviceId: item.serviceId,
              serviceName: item.serviceName,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              subtotal: item.subtotal,
            })),
          },
        },
      });

      // REGISTAR HISTÓRICO
      await transaction.orderActivity.create({
        data: {
          orderId: order.id,
          employeeId: adminId,
          action: OrderActivityAction.ORDER_CREATED,
          description: `Encomenda criada a partir do pedido público #${request.id}.`,
        },
      });

      // ASSOCIAR PEDIDO À ENCOMENDA
      await transaction.pickupRequest.update({
        where: { id },
        data: {
          status: PickupRequestStatus.CONVERTED,
          orderId: order.id,
        },
      });

      return transaction.order.findUnique({
        where: { id: order.id },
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
              employee: true,
            },
          },
        },
      });
    });
  }

  // VALIDAR DADOS CONFORME A MODALIDADE
  private validateRequest(data: CreatePickupRequestDto) {
    const requiresPickup =
      data.requestType === PickupRequestType.PICKUP_ONLY ||
      data.requestType === PickupRequestType.PICKUP_AND_DELIVERY;

    const requiresDelivery =
      data.requestType === PickupRequestType.DELIVERY_ONLY ||
      data.requestType === PickupRequestType.PICKUP_AND_DELIVERY;

    if (
      requiresPickup &&
      (!data.pickupAddress || !data.pickupDate || !data.pickupTime)
    ) {
      throw new BadRequestException(
        'Indique a morada, data e horário de recolha.',
      );
    }

    if (
      requiresDelivery &&
      (!data.deliveryAddress || !data.deliveryDate || !data.deliveryTime)
    ) {
      throw new BadRequestException(
        'Indique a morada, data e horário de entrega.',
      );
    }

    if (data.pickupDate && this.isPastDate(data.pickupDate)) {
      throw new BadRequestException(
        'A data de recolha não pode estar no passado.',
      );
    }

    if (data.deliveryDate && this.isPastDate(data.deliveryDate)) {
      throw new BadRequestException(
        'A data de entrega não pode estar no passado.',
      );
    }

    if (
      data.pickupDate &&
      data.deliveryDate &&
      new Date(data.deliveryDate) < new Date(data.pickupDate)
    ) {
      throw new BadRequestException(
        'A data de entrega não pode ser anterior à data de recolha.',
      );
    }
  }

  private isPastDate(value: string): boolean {
    const date = new Date(value);
    const today = new Date();

    date.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    return date < today;
  }
}
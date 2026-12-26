import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { PickupRequestsController } from './pickup-requests.controller.js';
import { PickupRequestsService } from './pickup-requests.service.js';
import { PickupRequestStatus } from '@prisma/client';

describe('PickupRequestsController', () => {
  let controller: PickupRequestsController;

  const pickupRequestsService = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    updateStatus: vi.fn(),
    convert: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PickupRequestsController],
      providers: [
        {
          provide: PickupRequestsService,
          useValue: pickupRequestsService,
        },
      ],
    }).compile();

    controller = module.get<PickupRequestsController>(
      PickupRequestsController,
    );
  });

  // CREATE

  describe('create', () => {
    it('deve criar um pedido público', async () => {
      const data = {
        customerName: 'João Silva',
        phone: '912345678',
        requestType: 'PICKUP_ONLY',
        items: [{ serviceId: 1, quantity: 2 }],
      } as any;

      const request = { id: 1, ...data };

      pickupRequestsService.create.mockResolvedValue(request);

      await expect(controller.create(data)).resolves.toEqual(request);

      expect(pickupRequestsService.create).toHaveBeenCalledWith(data);
    });

    it('deve propagar erros do service', async () => {
      const data = {} as any;
      const error = new Error('Erro ao criar pedido');

      pickupRequestsService.create.mockRejectedValue(error);

      await expect(controller.create(data)).rejects.toThrow(error);
    });
  });

  // FIND ALL

  describe('findAll', () => {
    it('deve devolver a lista de pedidos', async () => {
      const requests = [{ id: 1 }, { id: 2 }];

      pickupRequestsService.findAll.mockResolvedValue(requests);

      await expect(controller.findAll()).resolves.toEqual(requests);

      expect(pickupRequestsService.findAll).toHaveBeenCalledOnce();
    });

    it('deve propagar erros do service', async () => {
      const error = new Error('Erro ao listar pedidos');

      pickupRequestsService.findAll.mockRejectedValue(error);

      await expect(controller.findAll()).rejects.toThrow(error);
    });
  });

  // FIND ONE

  describe('findOne', () => {
    it('deve devolver um pedido pelo ID', async () => {
      const request = { id: 10, customerName: 'João Silva' };

      pickupRequestsService.findOne.mockResolvedValue(request);

      await expect(controller.findOne(10)).resolves.toEqual(request);

      expect(pickupRequestsService.findOne).toHaveBeenCalledWith(10);
    });

    it('deve propagar erros do service', async () => {
      const error = new Error('Pedido não encontrado');

      pickupRequestsService.findOne.mockRejectedValue(error);

      await expect(controller.findOne(10)).rejects.toThrow(error);
    });
  });

  // UPDATE STATUS

  describe('updateStatus', () => {
    it('deve aprovar um pedido', async () => {
      const data = {
        status: PickupRequestStatus.APPROVED,
      };

      const request = {
        id: 10,
        status: PickupRequestStatus.APPROVED,
      };

      pickupRequestsService.updateStatus.mockResolvedValue(request);

      await expect(controller.updateStatus(10, data)).resolves.toEqual(
        request,
      );

      expect(pickupRequestsService.updateStatus).toHaveBeenCalledWith(
        10,
        PickupRequestStatus.APPROVED,
      );
    });

    it('deve rejeitar um pedido', async () => {
      const data = {
        status: PickupRequestStatus.REJECTED,
      };

      const request = {
        id: 10,
        status: PickupRequestStatus.REJECTED,
      };

      pickupRequestsService.updateStatus.mockResolvedValue(request);

      await expect(controller.updateStatus(10, data)).resolves.toEqual(
        request,
      );

      expect(pickupRequestsService.updateStatus).toHaveBeenCalledWith(
        10,
        PickupRequestStatus.REJECTED,
      );
    });

    it('deve propagar erros do service', async () => {
      const data = {
        status: PickupRequestStatus.APPROVED,
      };

      const error = new Error('Erro ao atualizar estado');

      pickupRequestsService.updateStatus.mockRejectedValue(error);

      await expect(controller.updateStatus(10, data)).rejects.toThrow(error);
    });
  });

  // CONVERT

  describe('convert', () => {
    it('deve converter um pedido usando o ID do administrador autenticado', async () => {
      const request = {
        user: {
          id: 5,
          role: 'ADMIN',
        },
      } as any;

      const order = {
        id: 20,
        customerId: 1,
      };

      pickupRequestsService.convert.mockResolvedValue(order);

      await expect(controller.convert(10, request)).resolves.toEqual(order);

      expect(pickupRequestsService.convert).toHaveBeenCalledWith(10, 5);
    });

    it('deve propagar erros do service', async () => {
      const request = {
        user: {
          id: 5,
          role: 'ADMIN',
        },
      } as any;

      const error = new Error('Erro ao converter pedido');

      pickupRequestsService.convert.mockRejectedValue(error);

      await expect(controller.convert(10, request)).rejects.toThrow(error);
    });
  });
});
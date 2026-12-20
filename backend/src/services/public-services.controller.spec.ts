import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';

import { PublicServicesController } from './public-services.controller.js';
import { ServicesService } from './services.service.js';

describe('PublicServicesController', () => {
  let controller: PublicServicesController;

  const servicesService = {
    findPublic: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicServicesController],
      providers: [
        {
          provide: ServicesService,
          useValue: servicesService,
        },
      ],
    }).compile();

    controller = module.get<PublicServicesController>(
      PublicServicesController,
    );
  });

  describe('findAll', () => {
    it('deve devolver apenas os serviços ativos', async () => {
      const services = [
        { id: 1, name: 'Lavagem', active: true },
        { id: 2, name: 'Secagem', active: true },
      ];

      servicesService.findPublic.mockResolvedValue(services);

      await expect(controller.findAll()).resolves.toEqual(services);
      expect(servicesService.findPublic).toHaveBeenCalledOnce();
    });

    it('deve propagar erros do service', async () => {
      const error = new Error('Erro ao listar serviços');

      servicesService.findPublic.mockRejectedValue(error);

      await expect(controller.findAll()).rejects.toThrow(error);
    });
  });
});
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { beforeAll, afterAll, describe, it, vi } from 'vitest';
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { PickupRequestsService } from '../src/pickup-requests/pickup-requests.service.js';

describe('PickupRequestsController (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let employeeToken: string;

  const adminPassword = 'Admin123!';
  const employeePassword = 'Employee123!';

  const admin = {
    id: 1,
    name: 'Administrador Teste',
    email: 'admin@lavandariapro.test',
    password: bcrypt.hashSync(adminPassword, 10),
    role: 'ADMIN',
    active: true,
  };

  const employee = {
    id: 2,
    name: 'Funcionario Teste',
    email: 'employee@lavandariapro.test',
    password: bcrypt.hashSync(employeePassword, 10),
    role: 'EMPLOYEE',
    active: true,
  };

  const employees = [admin, employee];

  const pickupRequestData = {
    id: 1,
    customerName: 'João Silva',
    phone: '912345678',
    email: 'joao@example.com',
    pickupAddress: 'Rua de Lisboa, 10',
    deliveryAddress: 'Avenida de Roma, 20',
    pickupDate: '2027-01-10T00:00:00.000Z',
    pickupTime: '09:00-12:00',
    deliveryDate: '2027-01-12T00:00:00.000Z',
    deliveryTime: '14:00-18:00',
    requestType: 'PICKUP_AND_DELIVERY',
    status: 'PENDING',
    notes: 'Contactar antes da recolha.',
    items: [{ serviceId: 1, quantity: 2 }],
  };

  const mockPrismaService = {
    employee: {
      findUnique: vi.fn(
        async ({ where }: { where: { email?: string; id?: number } }) => {
          return (
            employees.find(
              item =>
                (where.email !== undefined && item.email === where.email) ||
                (where.id !== undefined && item.id === where.id),
            ) ?? null
          );
        },
      ),
    },
  };

  const mockPickupRequestsService = {
    create: vi.fn().mockResolvedValue(pickupRequestData),
    findAll: vi.fn().mockResolvedValue([pickupRequestData]),
    findOne: vi.fn().mockResolvedValue(pickupRequestData),
    updateStatus: vi.fn().mockResolvedValue({
      ...pickupRequestData,
      status: 'APPROVED',
    }),
    convert: vi.fn().mockResolvedValue({
      id: 10,
      customerId: 1,
      status: 'RECEIVED',
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(PickupRequestsService)
      .useValue(mockPickupRequestsService)
      .compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: admin.email,
        password: adminPassword,
      });

    adminToken = adminLogin.body.access_token;

    const employeeLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: employee.email,
        password: employeePassword,
      });

    employeeToken = employeeLogin.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Acesso público', () => {
    it('deve permitir submeter um pedido sem token JWT', async () => {
      await request(app.getHttpServer())
        .post('/public/pickup-requests')
        .send({
          customerName: 'João Silva',
          phone: '912345678',
          email: 'joao@example.com',
          pickupAddress: 'Rua de Lisboa, 10',
          deliveryAddress: 'Avenida de Roma, 20',
          pickupDate: '2027-01-10',
          pickupTime: '09:00-12:00',
          deliveryDate: '2027-01-12',
          deliveryTime: '14:00-18:00',
          requestType: 'PICKUP_AND_DELIVERY',
          notes: 'Contactar antes da recolha.',
          items: [{ serviceId: 1, quantity: 2 }],
        })
        .expect(201);

      expect(mockPickupRequestsService.create).toHaveBeenCalledOnce();
    });

    it('deve rejeitar um pedido sem nome do cliente', async () => {
      await request(app.getHttpServer())
        .post('/public/pickup-requests')
        .send({
          phone: '912345678',
          requestType: 'PICKUP_ONLY',
          pickupAddress: 'Rua de Lisboa, 10',
          pickupDate: '2027-01-10',
          pickupTime: '09:00-12:00',
          items: [{ serviceId: 1, quantity: 2 }],
        })
        .expect(400);
    });

    it('deve rejeitar um pedido sem serviços', async () => {
      await request(app.getHttpServer())
        .post('/public/pickup-requests')
        .send({
          customerName: 'João Silva',
          phone: '912345678',
          requestType: 'PICKUP_ONLY',
          pickupAddress: 'Rua de Lisboa, 10',
          pickupDate: '2027-01-10',
          pickupTime: '09:00-12:00',
          items: [],
        })
        .expect(400);
    });

    it('deve rejeitar uma modalidade inválida', async () => {
      await request(app.getHttpServer())
        .post('/public/pickup-requests')
        .send({
          customerName: 'João Silva',
          phone: '912345678',
          requestType: 'INVALID',
          items: [{ serviceId: 1, quantity: 2 }],
        })
        .expect(400);
    });
  });

  describe('Permissões ADMIN', () => {
    it('deve permitir listar pedidos', async () => {
      await request(app.getHttpServer())
        .get('/pickup-requests')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(mockPickupRequestsService.findAll).toHaveBeenCalledOnce();
    });

    it('deve permitir consultar um pedido', async () => {
      await request(app.getHttpServer())
        .get('/pickup-requests/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(mockPickupRequestsService.findOne).toHaveBeenCalledWith(1);
    });

    it('deve permitir aprovar um pedido', async () => {
      await request(app.getHttpServer())
        .patch('/pickup-requests/1/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'APPROVED' })
        .expect(200);

      expect(mockPickupRequestsService.updateStatus).toHaveBeenCalledWith(
        1,
        'APPROVED',
      );
    });

    it('deve permitir rejeitar um pedido', async () => {
      await request(app.getHttpServer())
        .patch('/pickup-requests/1/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'REJECTED' })
        .expect(200);
    });

    it('deve permitir converter um pedido', async () => {
      await request(app.getHttpServer())
        .post('/pickup-requests/1/convert')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(201);

      expect(mockPickupRequestsService.convert).toHaveBeenCalledWith(1, admin.id);
    });
  });

  describe('Permissões EMPLOYEE', () => {
    it('deve impedir listar pedidos', async () => {
      await request(app.getHttpServer())
        .get('/pickup-requests')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });

    it('deve impedir consultar um pedido', async () => {
      await request(app.getHttpServer())
        .get('/pickup-requests/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });

    it('deve impedir aprovar um pedido', async () => {
      await request(app.getHttpServer())
        .patch('/pickup-requests/1/status')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ status: 'APPROVED' })
        .expect(403);
    });

    it('deve impedir rejeitar um pedido', async () => {
      await request(app.getHttpServer())
        .patch('/pickup-requests/1/status')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ status: 'REJECTED' })
        .expect(403);
    });

    it('deve impedir converter um pedido', async () => {
      await request(app.getHttpServer())
        .post('/pickup-requests/1/convert')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });
  });

  describe('Autenticação', () => {
    it('deve impedir listar pedidos sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/pickup-requests')
        .expect(401);
    });

    it('deve impedir consultar pedidos sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/pickup-requests/1')
        .expect(401);
    });

    it('deve impedir alterar o estado sem token JWT', async () => {
      await request(app.getHttpServer())
        .patch('/pickup-requests/1/status')
        .send({ status: 'APPROVED' })
        .expect(401);
    });

    it('deve impedir converter pedidos sem token JWT', async () => {
      await request(app.getHttpServer())
        .post('/pickup-requests/1/convert')
        .expect(401);
    });
  });
});
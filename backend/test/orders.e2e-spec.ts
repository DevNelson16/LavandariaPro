import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { beforeAll, afterAll, describe, it, vi, expect } from 'vitest';
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { OrdersService } from '../src/orders/orders.service.js';

describe('OrdersController (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let employeeToken: string;
  let customerAToken: string;
  let customerBToken: string;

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

  const customers = [
    {
      id: 10,
      name: 'Cliente A',
      email: 'clienteA@teste.pt',
      active: true,
      hasAccount: true,
    },
    {
      id: 20,
      name: 'Cliente B',
      email: 'clienteB@teste.pt',
      active: true,
      hasAccount: true,
    },
  ];

  const customerOrders = [
    { id: 101, customerId: 10, total: 25 },
    { id: 102, customerId: 10, total: 15 },
    { id: 201, customerId: 20, total: 40 },
  ];

  const orderData = {
    id: 1,
    customerId: 1,
    employeeId: 2,
    status: 'RECEIVED',
    total: 25,
    notes: 'Encomenda de teste',
    estimatedDeliveryAt: new Date('2027-01-15'),
    items: [
      {
        serviceId: 1,
        quantity: 1,
        unitPrice: 25,
        subtotal: 25,
      },
    ],
  };

  const mockPrismaService = {
    employee: {
      findUnique: vi.fn(
        async ({ where }: { where: { email?: string; id?: number } }) => {
          return (
            employees.find(
              (item) =>
                (where.email !== undefined && item.email === where.email) ||
                (where.id !== undefined && item.id === where.id),
            ) ?? null
          );
        },
      ),
    },
    customer: {
      findUnique: vi.fn(
        async ({ where }: { where: { id: number } }) => {
          return customers.find((item) => item.id === where.id) ?? null;
        },
      ),
    },
  };

  const mockOrdersService = {
    findAll: vi.fn().mockResolvedValue([orderData]),
    findOne: vi.fn().mockResolvedValue(orderData),
    create: vi.fn().mockResolvedValue(orderData),
    update: vi.fn().mockResolvedValue(orderData),
    findByCustomerId: vi.fn(async (customerId: number) => {
      return customerOrders
        .filter((order) => order.customerId === customerId)
        .map(({ customerId: _customerId, ...order }) => order);
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(OrdersService)
      .useValue(mockOrdersService)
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

    const jwtService = app.get(JwtService);

    customerAToken = await jwtService.signAsync({
      sub: 10,
      type: 'customer',
    });

    customerBToken = await jwtService.signAsync({
      sub: 20,
      type: 'customer',
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Permissões ADMIN', () => {
    it('deve permitir listar encomendas', async () => {
      await request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('deve permitir consultar uma encomenda', async () => {
      await request(app.getHttpServer())
        .get('/orders/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('deve permitir criar uma encomenda', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: 1,
          employeeId: 2,
          notes: 'Nova encomenda',
          items: [{ serviceId: 1, quantity: 1 }],
        })
        .expect(201);
    });

    it('deve permitir atualizar uma encomenda', async () => {
      await request(app.getHttpServer())
        .patch('/orders/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'IN_PROGRESS',
          notes: 'Encomenda em processamento',
        })
        .expect(200);
    });

    it('deve permitir alterar o funcionário responsável', async () => {
      await request(app.getHttpServer())
        .patch('/orders/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ employeeId: 2 })
        .expect(200);
    });
  });

  describe('Permissões EMPLOYEE', () => {
    it('deve permitir listar encomendas', async () => {
      await request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200);
    });

    it('deve permitir consultar uma encomenda', async () => {
      await request(app.getHttpServer())
        .get('/orders/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200);
    });

    it('deve permitir criar uma encomenda', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          customerId: 1,
          notes: 'Encomenda criada por funcionário',
          items: [{ serviceId: 1, quantity: 2 }],
        })
        .expect(201);
    });

    it('deve permitir atualizar o estado e as observações', async () => {
      await request(app.getHttpServer())
        .patch('/orders/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          status: 'IN_PROGRESS',
          notes: 'Em processamento',
        })
        .expect(200);
    });

    it('deve impedir alterar o funcionário responsável', async () => {
      await request(app.getHttpServer())
        .patch('/orders/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({ employeeId: 1 })
        .expect(403);
    });

    it('deve impedir alterar a data prevista de entrega', async () => {
      await request(app.getHttpServer())
        .patch('/orders/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          estimatedDeliveryAt: '2027-01-20T12:00:00.000Z',
        })
        .expect(403);
    });
  });

  describe('Permissões CUSTOMER', () => {
    it('deve permitir ao Cliente A consultar as próprias encomendas', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders/my')
        .set('Authorization', `Bearer ${customerAToken}`)
        .expect(200);

      expect(response.body.map((order: { id: number }) => order.id))
        .toEqual([101, 102]);
    });

    it('deve permitir ao Cliente B consultar as próprias encomendas', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders/my')
        .set('Authorization', `Bearer ${customerBToken}`)
        .expect(200);

      expect(response.body.map((order: { id: number }) => order.id))
        .toEqual([201]);
    });

    it('não deve devolver encomendas de outro cliente', async () => {
      const response = await request(app.getHttpServer())
        .get('/orders/my')
        .set('Authorization', `Bearer ${customerAToken}`)
        .expect(200);

      const orderIds = response.body.map(
        (order: { id: number }) => order.id,
      );

      expect(orderIds).not.toContain(201);
    });

    it('deve impedir o cliente de listar todas as encomendas', async () => {
      await request(app.getHttpServer())
        .get('/orders')
        .set('Authorization', `Bearer ${customerAToken}`)
        .expect(403);
    });

    it('deve impedir o cliente de consultar uma encomenda diretamente', async () => {
      await request(app.getHttpServer())
        .get('/orders/101')
        .set('Authorization', `Bearer ${customerAToken}`)
        .expect(403);
    });

    it('deve impedir o cliente de criar encomendas diretamente', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({
          customerId: 10,
          items: [{ serviceId: 1, quantity: 1 }],
        })
        .expect(403);
    });

    it('deve impedir o cliente de atualizar encomendas', async () => {
      await request(app.getHttpServer())
        .patch('/orders/101')
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({ notes: 'Alteração não autorizada' })
        .expect(403);
    });

    it('deve impedir o funcionário de utilizar a rota exclusiva do cliente', async () => {
      await request(app.getHttpServer())
        .get('/orders/my')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });
  });

  describe('Autenticação', () => {
    it('deve impedir listar encomendas sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/orders')
        .expect(401);
    });

    it('deve impedir criar encomendas sem token JWT', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .send({
          customerId: 1,
          items: [{ serviceId: 1, quantity: 1 }],
        })
        .expect(401);
    });
  });

  describe('Validação dos dados', () => {
    it('deve rejeitar uma encomenda sem cliente', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          items: [{ serviceId: 1, quantity: 1 }],
        })
        .expect(400);
    });

    it('deve rejeitar uma encomenda sem artigos', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: 1,
          items: [],
        })
        .expect(400);
    });

    it('deve rejeitar uma quantidade inferior a 1', async () => {
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          customerId: 1,
          items: [{ serviceId: 1, quantity: 0 }],
        })
        .expect(400);
    });

    it('deve rejeitar um estado inválido', async () => {
      await request(app.getHttpServer())
        .patch('/orders/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'INVALID_STATUS' })
        .expect(400);
    });
  });
});
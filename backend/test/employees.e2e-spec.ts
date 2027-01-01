import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { beforeAll, afterAll, describe, it, vi } from 'vitest';
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { EmployeesService } from '../src/employees/employees.service.js';

describe('EmployeesController (e2e)', () => {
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

  const employeeData = {
    id: 2,
    name: employee.name,
    email: employee.email,
    role: employee.role,
    active: employee.active,
    createdAt: new Date(),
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
  };

  const mockEmployeesService = {
    findAll: vi.fn().mockResolvedValue([employeeData]),
    findOne: vi.fn().mockResolvedValue(employeeData),
    create: vi.fn().mockResolvedValue(employeeData),
    update: vi.fn().mockResolvedValue(employeeData),
    setActive: vi.fn().mockResolvedValue({
      ...employeeData,
      active: false,
    }),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(EmployeesService)
      .useValue(mockEmployeesService)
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

  describe('Permissões ADMIN', () => {
    it('deve permitir listar funcionários', async () => {
      await request(app.getHttpServer())
        .get('/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('deve permitir consultar um funcionário', async () => {
      await request(app.getHttpServer())
        .get('/employees/2')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('deve permitir criar um funcionário', async () => {
      await request(app.getHttpServer())
        .post('/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Novo Funcionário',
          email: 'novo@lavandariapro.test',
          password: 'Password123!',
          role: 'EMPLOYEE',
        })
        .expect(201);
    });

    it('deve permitir atualizar um funcionário', async () => {
      await request(app.getHttpServer())
        .patch('/employees/2')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Funcionário Atualizado',
        })
        .expect(200);
    });

    it('deve permitir alterar o estado de um funcionário', async () => {
      await request(app.getHttpServer())
        .patch('/employees/2/status?active=false')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });

    it('deve aceitar uma password com exatamente 72 bytes', async () => {
      await request(app.getHttpServer())
        .post('/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Funcionário Teste',
          email: 'limite72@lavandariapro.test',
          password: 'A'.repeat(72),
        })
        .expect(201);
    });

    it('deve rejeitar uma password com mais de 72 bytes', async () => {
      await request(app.getHttpServer())
        .post('/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Funcionário Teste',
          email: 'limite73@lavandariapro.test',
          password: 'A'.repeat(73),
        })
        .expect(400);
    });

    it('deve validar o tamanho da password em bytes UTF-8', async () => {
      await request(app.getHttpServer())
        .post('/employees')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Funcionário Teste',
          email: 'unicode@lavandariapro.test',
          password: 'é'.repeat(37),
        })
        .expect(400);
    });
  });

  describe('Permissões EMPLOYEE', () => {
    it('deve impedir listar funcionários', async () => {
      await request(app.getHttpServer())
        .get('/employees')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });

    it('deve impedir consultar um funcionário', async () => {
      await request(app.getHttpServer())
        .get('/employees/2')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });

    it('deve impedir criar um funcionário', async () => {
      await request(app.getHttpServer())
        .post('/employees')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Novo Funcionário',
          email: 'novo@lavandariapro.test',
          password: 'Password123!',
        })
        .expect(403);
    });

    it('deve impedir atualizar um funcionário', async () => {
      await request(app.getHttpServer())
        .patch('/employees/2')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Funcionário Atualizado',
        })
        .expect(403);
    });

    it('deve impedir alterar o estado de um funcionário', async () => {
      await request(app.getHttpServer())
        .patch('/employees/2/status?active=false')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403);
    });
  });

  describe('Autenticação', () => {
    it('deve impedir consultar funcionários sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/employees')
        .expect(401);
    });
  });
});
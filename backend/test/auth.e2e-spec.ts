import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { beforeAll, afterAll, describe, it, vi } from 'vitest';
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('AuthController (e2e)', () => {
  let app: INestApplication<App>;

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
    name: 'Funcionário Teste',
    email: 'employee@lavandariapro.test',
    password: bcrypt.hashSync(employeePassword, 10),
    role: 'EMPLOYEE',
    active: true,
  };

  const inactiveEmployee = {
    id: 3,
    name: 'Funcionário Inativo',
    email: 'inactive@lavandariapro.test',
    password: bcrypt.hashSync('Inactive123!', 10),
    role: 'EMPLOYEE',
    active: false,
  };

  const employees = [admin, employee, inactiveEmployee];

  const mockPrismaService = {
    employee: {
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { email?: string; id?: number };
        }) => {
          return (
            employees.find(
              (item) =>
                (where.email !== undefined &&
                  item.email === where.email) ||
                (where.id !== undefined && item.id === where.id),
            ) ?? null
          );
        },
      ),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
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
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /auth/login', () => {
    it('deve autenticar um administrador com credenciais válidas', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: adminPassword,
        })
        .expect(200);

      expect(response.body.access_token).toBeDefined();
      expect(response.body.employee).toEqual({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      });

      expect(response.body.employee.password).toBeUndefined();
    });

    it('deve autenticar um funcionário com credenciais válidas', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: employee.email,
          password: employeePassword,
        })
        .expect(200);

      expect(response.body.access_token).toBeDefined();
      expect(response.body.employee.role).toBe('EMPLOYEE');
    });

    it('deve rejeitar uma palavra-passe incorreta', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: 'WrongPassword123!',
        })
        .expect(401);
    });

    it('deve rejeitar um funcionário inexistente', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'unknown@lavandariapro.test',
          password: 'Password123!',
        })
        .expect(401);
    });

    it('deve rejeitar um funcionário inativo', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: inactiveEmployee.email,
          password: 'Inactive123!',
        })
        .expect(401);
    });

    it('deve rejeitar dados de autenticação inválidos', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'email-invalido',
          password: adminPassword,
        })
        .expect(400);
    });
  });

  describe('GET /auth/profile', () => {
    it('deve permitir que um administrador consulte o perfil', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: adminPassword,
        });

      await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(200)
        .expect({
          id: admin.id,
          email: admin.email,
          role: admin.role,
        });
    });

    it('deve impedir que um funcionário consulte o perfil', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: employee.email,
          password: employeePassword,
        });

      await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(403);
    });

    it('deve rejeitar o acesso sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);
    });
  });
});
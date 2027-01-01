import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import request from 'supertest'
import { App } from 'supertest/types.js'
import { beforeAll, afterAll, describe, it, vi } from 'vitest'
import * as bcrypt from 'bcryptjs'

import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/prisma/prisma.service.js'

describe('AuthController (e2e)', () => {
  let app: INestApplication<App>

  const adminPassword = 'Admin123!'
  const employeePassword = 'Employee123!'
  const customerPassword = 'Customer123!'

  const admin = {
    id: 1,
    name: 'Administrador Teste',
    email: 'admin@lavandariapro.test',
    password: bcrypt.hashSync(adminPassword, 10),
    role: 'ADMIN',
    active: true,
  }

  const employee = {
    id: 2,
    name: 'Funcionário Teste',
    email: 'employee@lavandariapro.test',
    password: bcrypt.hashSync(employeePassword, 10),
    role: 'EMPLOYEE',
    active: true,
  }

  const inactiveEmployee = {
    id: 3,
    name: 'Funcionário Inativo',
    email: 'inactive@lavandariapro.test',
    password: bcrypt.hashSync('Inactive123!', 10),
    role: 'EMPLOYEE',
    active: false,
  }

  const customer = {
    id: 10,
    name: 'Cliente Teste',
    email: 'customer@lavandariapro.test',
    password: bcrypt.hashSync(customerPassword, 10),
    active: true,
    hasAccount: true,
  }

  const employees = [admin, employee, inactiveEmployee]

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
          )
        },
      ),
    },

    customer: {
      findUnique: vi.fn(
        async ({ where }: { where: { email?: string; id?: number } }) => {
          if (
            (where.email !== undefined && customer.email === where.email) ||
            (where.id !== undefined && customer.id === where.id)
          ) {
            return customer
          }

          return null
        },
      ),
    },
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .compile()

    app = moduleFixture.createNestApplication()

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )

    await app.init()
  })

  afterAll(async () => {
    await app.close()
  })

  describe('POST /auth/login', () => {
    it('deve autenticar um administrador com credenciais válidas', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: adminPassword,
        })
        .expect(200)

      expect(response.body.access_token).toBeDefined()
      expect(response.body.employee).toEqual({
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      })

      expect(response.body.employee.password).toBeUndefined()
    })

    it('deve autenticar um funcionário com credenciais válidas', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: employee.email,
          password: employeePassword,
        })
        .expect(200)

      expect(response.body.access_token).toBeDefined()
      expect(response.body.employee.role).toBe('EMPLOYEE')
    })

    it('deve rejeitar uma palavra-passe incorreta', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: 'WrongPassword123!',
        })
        .expect(401)
    })

    it('deve rejeitar um funcionário inexistente', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'unknown@lavandariapro.test',
          password: 'Password123!',
        })
        .expect(401)
    })

    it('deve rejeitar um funcionário inativo', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: inactiveEmployee.email,
          password: 'Inactive123!',
        })
        .expect(401)
    })

    it('deve rejeitar dados de autenticação inválidos', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'email-invalido',
          password: adminPassword,
        })
        .expect(400)
    })
  })

  describe('POST /auth/customer/login', () => {
    it('deve autenticar um cliente com credenciais válidas', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/customer/login')
        .send({
          email: customer.email,
          password: customerPassword,
        })
        .expect(200)

      expect(response.body.access_token).toBeDefined()
      expect(response.body.customer).toEqual({
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: 'CUSTOMER',
      })

      expect(response.body.customer.password).toBeUndefined()
    })

    it('deve rejeitar uma palavra-passe incorreta', async () => {
      await request(app.getHttpServer())
        .post('/auth/customer/login')
        .send({
          email: customer.email,
          password: 'WrongPassword123!',
        })
        .expect(401)
    })
  })

  describe('GET /auth/profile', () => {
    it('deve permitir que um administrador consulte o perfil', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: admin.email,
          password: adminPassword,
        })

      await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(200)
        .expect({
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          type: 'employee',
        })
    })

    it('deve impedir que um funcionário consulte o perfil', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: employee.email,
          password: employeePassword,
        })

      await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(403)
    })

    it('deve rejeitar o acesso sem token JWT', async () => {
      await request(app.getHttpServer()).get('/auth/profile').expect(401)
    })
  })

  describe('GET /auth/customer/profile', () => {
    it('deve permitir que um cliente consulte o próprio perfil', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/customer/login')
        .send({
          email: customer.email,
          password: customerPassword,
        })

      await request(app.getHttpServer())
        .get('/auth/customer/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(200)
        .expect({
          id: customer.id,
          name: customer.name,
          email: customer.email,
          role: 'CUSTOMER',
          type: 'customer',
        })
    })

    it('deve impedir que um funcionário consulte o perfil do cliente', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: employee.email,
          password: employeePassword,
        })

      await request(app.getHttpServer())
        .get('/auth/customer/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(403)
    })

    it('deve impedir que um cliente consulte o perfil do administrador', async () => {
      const login = await request(app.getHttpServer())
        .post('/auth/customer/login')
        .send({
          email: customer.email,
          password: customerPassword,
        })

      await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${login.body.access_token}`)
        .expect(403)
    })

    it('deve rejeitar o acesso sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/auth/customer/profile')
        .expect(401)
    })
  })
})
import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import request from 'supertest'
import { App } from 'supertest/types.js'
import { beforeAll, afterAll, beforeEach, describe, it, vi } from 'vitest'
import * as bcrypt from 'bcryptjs'

import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/prisma/prisma.service.js'
import { CustomersService } from '../src/customers/customers.service.js'

describe('CustomersController (e2e)', () => {
  let app: INestApplication<App>
  let adminToken: string
  let employeeToken: string
  let customerToken: string

  const adminPassword = 'Admin123!'
  const employeePassword = 'Employee123!'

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
    name: 'Funcionario Teste',
    email: 'employee@lavandariapro.test',
    password: bcrypt.hashSync(employeePassword, 10),
    role: 'EMPLOYEE',
    active: true,
  }

  const employees = [admin, employee]

  const customer = {
    id: 1,
    name: 'Cliente Teste',
    phone: '912345678',
    email: 'cliente@teste.pt',
    address: 'Lisboa',
    active: true,
  }

  const customerAccount = {
    id: 10,
    name: 'Cliente Autenticado',
    email: 'customer@lavandariapro.test',
    password: bcrypt.hashSync('Customer123!', 10),
    active: true,
    hasAccount: true,
  }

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
          if (where.email === customerAccount.email) {
            return customerAccount
          }

          if (where.id === customerAccount.id) {
            return customerAccount
          }

          return null
        },
      ),
    },
  }

  const mockCustomersService = {
    findAll: vi.fn().mockResolvedValue([customer]),
    findInactive: vi.fn().mockResolvedValue([]),
    findOne: vi.fn().mockResolvedValue(customer),
    create: vi.fn().mockResolvedValue(customer),
    update: vi.fn().mockResolvedValue(customer),
    remove: vi.fn().mockResolvedValue({ ...customer, active: false }),
    activate: vi.fn().mockResolvedValue(customer),
    generateActivationToken: vi.fn().mockResolvedValue({
      message: 'Token de ativação gerado.',
      token: 'a'.repeat(64),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    }),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(CustomersService)
      .useValue(mockCustomersService)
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

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: admin.email,
        password: adminPassword,
      })

    adminToken = adminLogin.body.access_token

    const employeeLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: employee.email,
        password: employeePassword,
      })

    employeeToken = employeeLogin.body.access_token

    const customerLogin = await request(app.getHttpServer())
      .post('/auth/customer/login')
      .send({
        email: customerAccount.email,
        password: 'Customer123!',
      })

    customerToken = customerLogin.body.access_token
  })

  afterAll(async () => {
    await app.close()
  })

  describe('Permissões ADMIN', () => {
    it('deve permitir listar clientes', async () => {
      await request(app.getHttpServer())
        .get('/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir listar clientes inativos', async () => {
      await request(app.getHttpServer())
        .get('/customers/inactive')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir consultar um cliente', async () => {
      await request(app.getHttpServer())
        .get('/customers/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir criar um cliente', async () => {
      await request(app.getHttpServer())
        .post('/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Novo Cliente',
          phone: '912345678',
        })
        .expect(201)
    })

    it('deve permitir atualizar um cliente', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Cliente Atualizado',
        })
        .expect(200)
    })

    it('deve permitir desativar um cliente', async () => {
      await request(app.getHttpServer())
        .delete('/customers/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir reativar um cliente', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1/activate')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir gerar token de ativação', async () => {
      await request(app.getHttpServer())
        .post('/customers/1/account-activation')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(201)
        .expect(response => {
          expect(response.body.token).toBe('a'.repeat(64))
          expect(response.body.expiresAt).toBeDefined()
        })

      expect(mockCustomersService.generateActivationToken).toHaveBeenCalledWith(
        1,
      )
    })

    it('deve rejeitar propriedades sensíveis na criação de clientes', async () => {
      await request(app.getHttpServer())
        .post('/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Novo Cliente',
          phone: '912345678',
          password: 'Password123!',
          active: false,
          hasAccount: true,
        })
        .expect(400)

      expect(mockCustomersService.create).not.toHaveBeenCalled()
    })

    it('deve rejeitar propriedades sensíveis na atualização de clientes', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          active: false,
          hasAccount: true,
          password: 'Password123!',
          activationTokenHash: 'token-hash',
        })
        .expect(400)

      expect(mockCustomersService.update).not.toHaveBeenCalled()
    })
  })

  describe('Permissões EMPLOYEE', () => {
    it('deve permitir listar clientes', async () => {
      await request(app.getHttpServer())
        .get('/customers')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200)
    })

    it('deve permitir consultar um cliente', async () => {
      await request(app.getHttpServer())
        .get('/customers/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200)
    })

    it('deve permitir criar um cliente', async () => {
      await request(app.getHttpServer())
        .post('/customers')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Novo Cliente',
          phone: '923456789',
        })
        .expect(201)
    })

    it('deve impedir listar clientes inativos', async () => {
      await request(app.getHttpServer())
        .get('/customers/inactive')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403)
    })

    it('deve impedir atualizar um cliente', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Cliente Atualizado',
        })
        .expect(403)
    })

    it('deve impedir desativar um cliente', async () => {
      await request(app.getHttpServer())
        .delete('/customers/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403)
    })

    it('deve impedir reativar um cliente', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1/activate')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403)
    })

    it('deve impedir gerar tokens de ativação', async () => {
      await request(app.getHttpServer())
        .post('/customers/1/account-activation')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403)

      expect(
        mockCustomersService.generateActivationToken,
      ).not.toHaveBeenCalled()
    })
  })

  describe('Permissões CUSTOMER', () => {
    it('deve impedir listar clientes', async () => {
      await request(app.getHttpServer())
        .get('/customers')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir consultar clientes', async () => {
      await request(app.getHttpServer())
        .get('/customers/1')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir criar clientes', async () => {
      await request(app.getHttpServer())
        .post('/customers')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Novo Cliente',
          phone: '934567890',
        })
        .expect(403)
    })

    it('deve impedir atualizar clientes', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Cliente Atualizado',
        })
        .expect(403)
    })

    it('deve impedir desativar clientes', async () => {
      await request(app.getHttpServer())
        .delete('/customers/1')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir reativar clientes', async () => {
      await request(app.getHttpServer())
        .patch('/customers/1/activate')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir gerar tokens de ativação', async () => {
      await request(app.getHttpServer())
        .post('/customers/1/account-activation')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })
  })

  describe('Autenticação', () => {
    it('deve impedir listar clientes sem token JWT', async () => {
      await request(app.getHttpServer()).get('/customers').expect(401)
    })

    it('deve impedir criar clientes sem token JWT', async () => {
      await request(app.getHttpServer())
        .post('/customers')
        .send({
          name: 'Novo Cliente',
          phone: '934567890',
        })
        .expect(401)
    })

    it('deve impedir gerar tokens sem autenticação', async () => {
      await request(app.getHttpServer())
        .post('/customers/1/account-activation')
        .expect(401)
    })
  })
})

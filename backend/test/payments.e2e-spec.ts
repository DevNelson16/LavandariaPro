import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import { App } from 'supertest/types.js'
import { beforeAll, afterAll, describe, it, vi, } from 'vitest'
import * as bcrypt from 'bcryptjs'

import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/prisma/prisma.service.js'
import { PaymentsService } from '../src/payments/payments.service.js'

describe('PaymentsController (e2e)', () => {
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
    id: 10,
    name: 'Cliente Teste',
    email: 'cliente@teste.pt',
    active: true,
    hasAccount: true,
  }

  const paymentData = {
    id: 1,
    orderId: 1,
    amount: 25,
    method: 'CASH',
    status: 'PAID',
    createdAt: new Date(),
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
      findUnique: vi.fn(async ({ where }: { where: { id: number } }) => {
        return where.id === customer.id ? customer : null
      }),
    },
  }

  const mockPaymentsService = {
    findAll: vi.fn().mockResolvedValue([paymentData]),
    findOne: vi.fn().mockResolvedValue(paymentData),
    create: vi.fn().mockResolvedValue(paymentData),
    update: vi.fn().mockResolvedValue(paymentData),
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(PaymentsService)
      .useValue(mockPaymentsService)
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

    const jwtService = app.get(JwtService)

    customerToken = await jwtService.signAsync({
      sub: customer.id,
      type: 'customer',
    })
  })

  afterAll(async () => {
    await app.close()
  })

  describe('Permissões ADMIN', () => {
    it('deve permitir listar pagamentos', async () => {
      await request(app.getHttpServer())
        .get('/payments')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir consultar um pagamento', async () => {
      await request(app.getHttpServer())
        .get('/payments/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir criar um pagamento', async () => {
      await request(app.getHttpServer())
        .post('/payments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          orderId: 1,
          method: 'CASH',
        })
        .expect(201)
    })

    it('deve permitir atualizar o estado de um pagamento', async () => {
      await request(app.getHttpServer())
        .patch('/payments/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'REFUNDED',
        })
        .expect(200)
    })
  })

  describe('Permissões EMPLOYEE', () => {
    it('deve permitir listar pagamentos', async () => {
      await request(app.getHttpServer())
        .get('/payments')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200)
    })

    it('deve permitir consultar um pagamento', async () => {
      await request(app.getHttpServer())
        .get('/payments/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200)
    })

    it('deve impedir criar pagamentos', async () => {
      await request(app.getHttpServer())
        .post('/payments')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          orderId: 1,
          method: 'CASH',
        })
        .expect(403)
    })

    it('deve impedir atualizar pagamentos', async () => {
      await request(app.getHttpServer())
        .patch('/payments/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          status: 'REFUNDED',
        })
        .expect(403)
    })
  })

  describe('Permissões CUSTOMER', () => {
    it('deve impedir listar todos os pagamentos', async () => {
      await request(app.getHttpServer())
        .get('/payments')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir consultar um pagamento pelo ID', async () => {
      await request(app.getHttpServer())
        .get('/payments/1')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir criar pagamentos', async () => {
      await request(app.getHttpServer())
        .post('/payments')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          orderId: 1,
          method: 'CASH',
        })
        .expect(403)
    })

    it('deve impedir atualizar pagamentos', async () => {
      await request(app.getHttpServer())
        .patch('/payments/1')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          status: 'REFUNDED',
        })
        .expect(403)
    })
  })

  describe('Autenticação', () => {
    it('deve impedir listar pagamentos sem token JWT', async () => {
      await request(app.getHttpServer()).get('/payments').expect(401)
    })

    it('deve impedir criar pagamentos sem token JWT', async () => {
      await request(app.getHttpServer())
        .post('/payments')
        .send({
          orderId: 1,
          method: 'CASH',
        })
        .expect(401)
    })
  })

  describe('Validação dos dados', () => {
    it('deve rejeitar um orderId inferior a 1', async () => {
      await request(app.getHttpServer())
        .post('/payments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          orderId: 0,
          method: 'CASH',
        })
        .expect(400)
    })

    it('deve rejeitar um método de pagamento inválido', async () => {
      await request(app.getHttpServer())
        .post('/payments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          orderId: 1,
          method: 'INVALID_METHOD',
        })
        .expect(400)
    })

    it('deve rejeitar um estado de pagamento inválido', async () => {
      await request(app.getHttpServer())
        .patch('/payments/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'INVALID_STATUS',
        })
        .expect(400)
    })
  })
})

import { Test, TestingModule } from '@nestjs/testing'
import { INestApplication, ValidationPipe } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import { App } from 'supertest/types.js'
import { beforeAll, afterAll, describe, it, vi } from 'vitest'
import * as bcrypt from 'bcryptjs'

import { AppModule } from '../src/app.module.js'
import { PrismaService } from '../src/prisma/prisma.service.js'
import { ServicesService } from '../src/services/services.service.js'

describe('ServicesController (e2e)', () => {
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

  const serviceData = {
    id: 1,
    name: 'Lavagem de tapetes',
    description: 'Lavagem profissional de tapetes',
    price: 25,
    active: true,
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

  const mockServicesService = {
    findPublic: vi.fn().mockResolvedValue([serviceData]),
    findAll: vi.fn().mockResolvedValue([serviceData]),
    findOne: vi.fn().mockResolvedValue(serviceData),
    create: vi.fn().mockResolvedValue(serviceData),
    update: vi.fn().mockResolvedValue(serviceData),
    setActive: vi.fn().mockResolvedValue({
      ...serviceData,
      active: false,
    }),
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrismaService)
      .overrideProvider(ServicesService)
      .useValue(mockServicesService)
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
    it('deve permitir listar serviços', async () => {
      await request(app.getHttpServer())
        .get('/services')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir consultar um serviço', async () => {
      await request(app.getHttpServer())
        .get('/services/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })

    it('deve permitir criar um serviço', async () => {
      await request(app.getHttpServer())
        .post('/services')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Lavagem de edredões',
          price: 18.5,
          description: 'Lavagem profissional',
        })
        .expect(201)
    })

    it('deve permitir atualizar um serviço', async () => {
      await request(app.getHttpServer())
        .patch('/services/1')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Lavagem de tapetes premium',
          price: 30,
        })
        .expect(200)
    })

    it('deve permitir alterar o estado de um serviço', async () => {
      await request(app.getHttpServer())
        .patch('/services/1/status?active=false')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
    })
  })

  describe('Permissões EMPLOYEE', () => {
    it('deve permitir listar serviços', async () => {
      await request(app.getHttpServer())
        .get('/services')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200)
    })

    it('deve permitir consultar um serviço', async () => {
      await request(app.getHttpServer())
        .get('/services/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(200)
    })

    it('deve impedir criar um serviço', async () => {
      await request(app.getHttpServer())
        .post('/services')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Novo Serviço',
          price: 15,
        })
        .expect(403)
    })

    it('deve impedir atualizar um serviço', async () => {
      await request(app.getHttpServer())
        .patch('/services/1')
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          name: 'Serviço Atualizado',
        })
        .expect(403)
    })

    it('deve impedir alterar o estado de um serviço', async () => {
      await request(app.getHttpServer())
        .patch('/services/1/status?active=false')
        .set('Authorization', `Bearer ${employeeToken}`)
        .expect(403)
    })
  })

  describe('Permissões CUSTOMER', () => {
    it('deve impedir clientes de listar serviços internos', async () => {
      await request(app.getHttpServer())
        .get('/services')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })

    it('deve impedir clientes de consultar serviços internos por ID', async () => {
      await request(app.getHttpServer())
        .get('/services/1')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403)
    })
  })

  describe('Autenticação', () => {
    it('deve impedir listar serviços sem token JWT', async () => {
      await request(app.getHttpServer()).get('/services').expect(401)
    })
  })

  describe('Acesso público', () => {
    it('deve permitir consultar serviços ativos sem token JWT', async () => {
      await request(app.getHttpServer())
        .get('/public/services')
        .expect(200)
        .expect([serviceData])

      expect(mockServicesService.findPublic).toHaveBeenCalledOnce()
    })
  })
})
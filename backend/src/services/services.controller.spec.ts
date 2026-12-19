import { Test, TestingModule } from '@nestjs/testing'
import { ServicesController } from './services.controller.js'
import { ServicesService } from './services.service.js'

describe('ServicesController', () => {
  let controller: ServicesController

  const servicesService = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setActive: vi.fn(),
  }

  beforeEach(async () => {
    vi.clearAllMocks()

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ServicesController],
      providers: [
        {
          provide: ServicesService,
          useValue: servicesService,
        },
      ],
    }).compile()

    controller = module.get<ServicesController>(ServicesController)
  })

  describe('findAll', () => {
    it('deve devolver a lista de serviços', async () => {
      const services = [{ id: 1, name: 'Lavagem' }, { id: 2, name: 'Secagem' }]

      servicesService.findAll.mockResolvedValue(services)

      await expect(controller.findAll()).resolves.toEqual(services)
      expect(servicesService.findAll).toHaveBeenCalledOnce()
    })

    it('deve propagar erros do service', async () => {
      const error = new Error('Erro ao listar serviços')

      servicesService.findAll.mockRejectedValue(error)

      await expect(controller.findAll()).rejects.toThrow(error)
    })
  })

  describe('findOne', () => {
    it('deve devolver um serviço pelo ID', async () => {
      const service = { id: 10, name: 'Lavagem' }

      servicesService.findOne.mockResolvedValue(service)

      await expect(controller.findOne(10)).resolves.toEqual(service)
      expect(servicesService.findOne).toHaveBeenCalledWith(10)
    })

    it('deve propagar erros do service', async () => {
      const error = new Error('Serviço não encontrado')

      servicesService.findOne.mockRejectedValue(error)

      await expect(controller.findOne(10)).rejects.toThrow(error)
    })
  })

  describe('create', () => {
    it('deve criar um serviço', async () => {
      const data = {
        name: 'Lavagem',
        price: 15,
      } as any

      const service = { id: 1, ...data }

      servicesService.create.mockResolvedValue(service)

      await expect(controller.create(data)).resolves.toEqual(service)
      expect(servicesService.create).toHaveBeenCalledWith(data)
    })

    it('deve propagar erros do service', async () => {
      const data = {
        name: 'Lavagem',
        price: 15,
      } as any

      const error = new Error('Erro ao criar serviço')

      servicesService.create.mockRejectedValue(error)

      await expect(controller.create(data)).rejects.toThrow(error)
    })
  })

  describe('update', () => {
    it('deve atualizar um serviço', async () => {
      const data = { name: 'Lavagem Premium' } as any
      const service = { id: 10, name: 'Lavagem Premium' }

      servicesService.update.mockResolvedValue(service)

      await expect(controller.update(10, data)).resolves.toEqual(service)
      expect(servicesService.update).toHaveBeenCalledWith(10, data)
    })

    it('deve propagar erros do service', async () => {
      const data = { name: 'Lavagem Premium' } as any
      const error = new Error('Erro ao atualizar serviço')

      servicesService.update.mockRejectedValue(error)

      await expect(controller.update(10, data)).rejects.toThrow(error)
    })
  })

  describe('setActive', () => {
    it('deve ativar um serviço', async () => {
      const service = { id: 10, isActive: true }

      servicesService.setActive.mockResolvedValue(service)

      await expect(controller.setActive(10, true)).resolves.toEqual(service)
      expect(servicesService.setActive).toHaveBeenCalledWith(10, true)
    })

    it('deve desativar um serviço', async () => {
      const service = { id: 10, isActive: false }

      servicesService.setActive.mockResolvedValue(service)

      await expect(controller.setActive(10, false)).resolves.toEqual(service)
      expect(servicesService.setActive).toHaveBeenCalledWith(10, false)
    })
  })
})
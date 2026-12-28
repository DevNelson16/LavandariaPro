import { AuthService } from './auth.service.js'
import { LoginDto } from './dto/login.dto.js'
import { ActivateCustomerDto } from './dto/activate-customer.dto.js'
import { JwtAuthGuard } from './jwt-auth.guard.js'
import { Roles } from './decorators/roles.decorator.js'
import { RolesGuard } from './roles.guard.js'

import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
  Req,
} from '@nestjs/common'

import type { AuthenticatedRequest } from '../common/types/authenticated-request.js'

@Controller('auth')
export class AuthController {
  constructor (private readonly authService: AuthService) {}

  // LOGIN DE FUNCIONÁRIOS
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login (@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto)
  }

  // LOGIN DE CLIENTES
  @Post('customer/login')
  @HttpCode(HttpStatus.OK)
  loginCustomer (@Body() loginDto: LoginDto) {
    return this.authService.loginCustomer(loginDto)
  }

  // ATIVAÇÃO DA CONTA DO CLIENTE
  @Post('customer/activate')
  @HttpCode(HttpStatus.OK)
  activateCustomer (@Body() dto: ActivateCustomerDto) {
    return this.authService.activateCustomer(dto)
  }

  // PERFIL DO CLIENTE
  @Get('customer/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('CUSTOMER')
  getCustomerProfile (@Req() request: AuthenticatedRequest) {
    return request.user
  }

  // PERFIL DO ADMINISTRADOR
  @Get('profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  getProfile (@Req() request: AuthenticatedRequest) {
    return request.user
  }
}
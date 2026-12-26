import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { EmployeeRole } from '@prisma/client';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../common/types/authenticated-request.js';

import { PickupRequestsService } from './pickup-requests.service.js';
import { CreatePickupRequestDto } from './dto/create-pickup-request.dto.js';
import { UpdatePickupRequestStatusDto } from './dto/update-pickup-request-status.dto.js';

@Controller()
export class PickupRequestsController {
  constructor(
    private readonly pickupRequestsService: PickupRequestsService,
  ) {}

  // SUBMISSÃO PÚBLICA
  @Post('public/pickup-requests')
  create(@Body() data: CreatePickupRequestDto) {
    return this.pickupRequestsService.create(data);
  }

  // ROTAS EXCLUSIVAS PARA ADMINISTRADORES
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  @Get('pickup-requests')
  findAll() {
    return this.pickupRequestsService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  @Get('pickup-requests/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.pickupRequestsService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  @Patch('pickup-requests/:id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdatePickupRequestStatusDto,
  ) {
    return this.pickupRequestsService.updateStatus(id, data.status);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(EmployeeRole.ADMIN)
  @Post('pickup-requests/:id/convert')
  convert(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.pickupRequestsService.convert(id, request.user.id);
  }
}
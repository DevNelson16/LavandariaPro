import { Module } from '@nestjs/common';

import { PrismaModule } from '../prisma/prisma.module.js';
import { PickupRequestsController } from './pickup-requests.controller.js';
import { PickupRequestsService } from './pickup-requests.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [PickupRequestsController],
  providers: [PickupRequestsService],
  exports: [PickupRequestsService],
})
export class PickupRequestsModule {}

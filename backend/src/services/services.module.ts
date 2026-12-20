import { Module } from '@nestjs/common';

import { ServicesController } from './services.controller.js';
import { ServicesService } from './services.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PublicServicesController } from './public-services.controller.js';

@Module({
  imports: [PrismaModule],
 controllers: [ServicesController, PublicServicesController],
  providers: [ServicesService],
})
export class ServicesModule {}
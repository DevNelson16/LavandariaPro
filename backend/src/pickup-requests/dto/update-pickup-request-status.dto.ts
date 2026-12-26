import { IsEnum } from 'class-validator';
import { PickupRequestStatus } from '@prisma/client';

export class UpdatePickupRequestStatusDto {
  @IsEnum(PickupRequestStatus)
  status: PickupRequestStatus;
}

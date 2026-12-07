import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  IsDateString,
  IsArray,
  ValidateNested,
  ArrayMinSize,
  MinDate,
} from 'class-validator'

import { Type } from 'class-transformer'

class CreateOrderItemDto {
  @IsInt()
  @Min(1)
  serviceId: number

  @IsInt()
  @Min(1)
  quantity: number
}

export class CreateOrderDto {
  @IsInt()
  @Min(1)
  customerId: number

  @IsOptional()
  @IsInt()
  @Min(1)
  employeeId?: number

  @IsOptional()
  @IsDateString()
  @MinDate(new Date(), {
    message: 'A data de entrega não pode ser anterior à data atual.',
  })
  estimatedDeliveryAt?: string

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[]
}

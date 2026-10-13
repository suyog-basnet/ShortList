import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateAtsDto {
  @ApiProperty()
  @IsUUID()
  resumeId: string;
}

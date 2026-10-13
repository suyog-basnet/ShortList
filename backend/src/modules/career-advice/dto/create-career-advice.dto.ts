import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateCareerAdviceDto {
  @ApiProperty()
  @IsUUID()
  resumeId: string;
}

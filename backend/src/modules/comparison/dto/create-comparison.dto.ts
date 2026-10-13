import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class CreateComparisonDto {
  @ApiProperty()
  @IsUUID()
  resumeId: string;

  @ApiProperty()
  @IsUUID()
  jobDescriptionId: string;
}

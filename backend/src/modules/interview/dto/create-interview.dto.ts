import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';

export class CreateInterviewDto {
  @ApiProperty()
  @IsUUID()
  resumeId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  jobDescriptionId?: string;

  @ApiPropertyOptional({ enum: ['easy', 'medium', 'hard'] })
  @IsOptional()
  @IsIn(['easy', 'medium', 'hard'])
  difficulty?: 'easy' | 'medium' | 'hard';

  @ApiPropertyOptional({ enum: ['behavioral', 'technical', 'hr'] })
  @IsOptional()
  @IsIn(['behavioral', 'technical', 'hr'])
  category?: 'behavioral' | 'technical' | 'hr';
}

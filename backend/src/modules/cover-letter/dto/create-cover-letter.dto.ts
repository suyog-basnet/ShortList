import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export const COVER_LETTER_TONES = ['formal', 'enthusiastic', 'concise'] as const;

export class CreateCoverLetterDto {
  @ApiProperty()
  @IsUUID()
  resumeId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  jobDescriptionId?: string;

  @ApiProperty()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  companyName: string;

  @ApiProperty()
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  roleTitle: string;

  @ApiProperty({ enum: COVER_LETTER_TONES })
  @IsIn(COVER_LETTER_TONES as unknown as string[])
  tone: (typeof COVER_LETTER_TONES)[number];
}

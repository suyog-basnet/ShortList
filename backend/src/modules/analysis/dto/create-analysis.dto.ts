import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateAnalysisDto {
  @ApiProperty()
  @IsUUID()
  resumeId: string;
}

export class RewriteDto {
  @ApiProperty({ description: 'Resume snippets (e.g. weak bullet points) to rewrite', type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MinLength(5, { each: true })
  @MaxLength(2000, { each: true })
  sections: string[];
}

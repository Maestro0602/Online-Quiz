import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested
} from 'class-validator';
import { Type } from 'class-transformer';

export class QuestionInputDto {
  @ApiProperty({ example: 'What does HTTP 403 mean?' })
  @IsString()
  @IsNotEmpty()
  prompt!: string;

  @ApiProperty({ type: [String], example: ['Forbidden', 'Not Found'] })
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(4)
  @IsString({ each: true })
  options!: string[];

  @ApiProperty({ minimum: 0, maximum: 3, example: 0 })
  @IsInt()
  @Min(0)
  @Max(3)
  correct_option_index!: number;

  @ApiPropertyOptional({ minimum: 100, maximum: 5000, example: 1000 })
  @IsOptional()
  @IsNumber()
  @Min(100)
  @Max(5000)
  base_points?: number;

  @ApiPropertyOptional({ minimum: 5, maximum: 120, example: 20 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(120)
  time_limit_seconds?: number;

  @ApiPropertyOptional({ example: 'const x: number = 42;' })
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  code_snippet?: string;

  @ApiPropertyOptional({ example: 'https://example.com/diagram.png' })
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  image_url?: string;
}

export class CreateQuizDto {
  @ApiProperty({ example: 'Web Security Fundamentals' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  @ApiPropertyOptional({ example: 'Quick quiz covering XSS, IDOR, and CSP' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  is_published?: boolean;

  @ApiProperty({ type: [QuestionInputDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuestionInputDto)
  questions!: QuestionInputDto[];
}

export class UpdateQuizDto {
  @ApiPropertyOptional({ example: 'Updated Quiz Title' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  is_published?: boolean;

  @ApiPropertyOptional({ type: [QuestionInputDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuestionInputDto)
  questions?: QuestionInputDto[];
}

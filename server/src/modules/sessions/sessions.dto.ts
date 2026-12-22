import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateSessionDto {
  @ApiProperty({ example: 'quiz-cs-101' })
  @IsString()
  @IsNotEmpty()
  quiz_id!: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 4, example: 2 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  team_count?: number;
}

export class JoinSessionDto {
  @ApiProperty({ example: 'stud-123' })
  @IsString()
  @IsNotEmpty()
  user_id!: string;

  @ApiProperty({ maxLength: 60, example: 'Alex' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  user_name!: string;

  @ApiPropertyOptional({ maxLength: 10, example: 'AL' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  avatar?: string;
}

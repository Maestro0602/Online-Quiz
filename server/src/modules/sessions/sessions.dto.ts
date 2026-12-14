import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateSessionDto {
  @IsString()
  @IsNotEmpty()
  quiz_id!: string;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(4)
  team_count?: number;
}

export class JoinSessionDto {
  @IsString()
  @IsNotEmpty()
  user_id!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  user_name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  avatar?: string;
}

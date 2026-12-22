import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'ada@university.edu' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class DemoLoginDto {
  @ApiProperty({ example: 'u-inst-1' })
  @IsString()
  @IsNotEmpty()
  user_id!: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Sarah Connor' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'sarah@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 4, maxLength: 128, example: 'StrongPassword123' })
  @IsString()
  @MinLength(4)
  @MaxLength(128)
  password!: string;

  @ApiPropertyOptional({ enum: ['instructor', 'teacher', 'student', 'user'] })
  @IsOptional()
  @IsIn(['instructor', 'teacher', 'student', 'user'])
  role?: string;

  @ApiPropertyOptional({ maxLength: 10, example: 'SC' })
  @IsOptional()
  @IsString()
  @MaxLength(10)
  avatar?: string;

  @ApiPropertyOptional({ description: 'Optional invite code to unlock host role' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  host_code?: string;
}

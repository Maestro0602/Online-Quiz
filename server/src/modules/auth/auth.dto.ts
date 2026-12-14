import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class DemoLoginDto {
  @IsString()
  @IsNotEmpty()
  user_id!: string;
}

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(4)
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsIn(['instructor', 'teacher', 'student', 'user'])
  role?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  avatar?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  host_code?: string;
}

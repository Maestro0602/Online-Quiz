export class LoginDto {
  email?: string;
  password?: string;
}

export class DemoLoginDto {
  user_id?: string;
}

export class RegisterDto {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
  avatar?: string;
  host_code?: string;
}

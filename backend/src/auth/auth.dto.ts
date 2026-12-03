import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Email đăng nhập không hợp lệ.' })
  @MaxLength(254)
  email: string;

  @IsString({ message: 'Vui lòng nhập mật khẩu.' })
  @MinLength(8, { message: 'Mật khẩu phải từ 8 ký tự trở lên.' })
  @MaxLength(256)
  password: string;
}

export class ChangePasswordDto {
  @IsString({ message: 'Vui lòng nhập mật khẩu hiện tại.' })
  @MinLength(8, { message: 'Mật khẩu hiện tại phải từ 8 ký tự trở lên.' })
  @MaxLength(256)
  currentPassword: string;

  @IsString({ message: 'Vui lòng nhập mật khẩu mới.' })
  @MinLength(8, { message: 'Mật khẩu mới phải từ 8 ký tự trở lên.' })
  @MaxLength(256)
  newPassword: string;
}

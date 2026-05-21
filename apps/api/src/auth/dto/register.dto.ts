import {
  IsEmail, IsString, MinLength, MaxLength, Matches,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({ example: 'Família Silva' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  tenantName: string;

  @ApiProperty({ example: 'João Silva' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  userName: string;

  @ApiProperty({ example: 'joao@silva.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Senha@123' })
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Senha deve ter ao menos 1 maiúscula, 1 minúscula e 1 número',
  })
  password: string;
}

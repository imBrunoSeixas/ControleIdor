import { ApiProperty } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class CreateUsuarioDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ description: 'Senha inicial do usuário' })
  @IsString()
  @MinLength(8)
  senha: string;

  @ApiProperty({ enum: Role })
  @IsEnum(Role)
  role: Role;
}

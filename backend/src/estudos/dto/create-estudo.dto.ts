import { ApiProperty } from '@nestjs/swagger';
import { EstudoStatus } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateEstudoDto {
  @ApiProperty({ example: 'SoundTrack B' })
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiProperty({ example: 'D7404C00001' })
  @IsString()
  @IsNotEmpty()
  protocolo: string;

  @ApiProperty({ enum: EstudoStatus, required: false, default: EstudoStatus.ATIVO })
  @IsOptional()
  @IsEnum(EstudoStatus)
  status?: EstudoStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  observacoes?: string;
}

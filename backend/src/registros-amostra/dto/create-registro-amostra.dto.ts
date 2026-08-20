import { ApiProperty } from '@nestjs/swagger';
import { StatusEmbarque, TipoTransporte } from '@prisma/client';
import { IsDateString, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateRegistroAmostraDto {
  @ApiProperty()
  @IsDateString()
  dataRegistro: string;

  @ApiProperty({ description: 'Código do participante; resolvido ou criado automaticamente dentro do estudo' })
  @IsString()
  @IsNotEmpty()
  participanteCodigo: string;

  @ApiProperty()
  @IsUUID()
  estudoId: string;

  @ApiProperty({ example: 'C10D1' })
  @IsString()
  @IsNotEmpty()
  visita: string;

  @ApiProperty({ required: false, description: 'Pode conter múltiplos números separados por "/" ou ";"' })
  @IsOptional()
  @IsString()
  accessionNumber?: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  awb: string;

  @ApiProperty()
  @IsDateString()
  dataAgendamento: string;

  @ApiProperty({ description: 'Data em que a coleta efetivamente ocorreu; base para o cálculo do lead time' })
  @IsDateString()
  dataColeta: string;

  @ApiProperty({ enum: TipoTransporte })
  @IsEnum(TipoTransporte)
  tipoTransporte: TipoTransporte;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  dataEmbarque?: string;

  @ApiProperty({ required: false, description: 'Obrigatório quando statusEmbarque = ENVIADO' })
  @IsOptional()
  @IsUUID()
  courierId?: string;

  @ApiProperty({ enum: StatusEmbarque })
  @IsEnum(StatusEmbarque)
  statusEmbarque: StatusEmbarque;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  observacoes?: string;
}

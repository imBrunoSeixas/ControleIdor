import { ApiPropertyOptional } from '@nestjs/swagger';
import { StatusEmbarque } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryRegistroAmostraDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  estudoId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  courierId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  participanteId?: string;

  @ApiPropertyOptional({ enum: StatusEmbarque })
  @IsOptional()
  @IsEnum(StatusEmbarque)
  statusEmbarque?: StatusEmbarque;

  @ApiPropertyOptional({ description: 'Filtra por dataAgendamento >= dataInicio' })
  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @ApiPropertyOptional({ description: 'Filtra por dataAgendamento <= dataFim' })
  @IsOptional()
  @IsDateString()
  dataFim?: string;

  @ApiPropertyOptional({ description: 'Busca por accession number, AWB ou código do participante' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filtra amostras atrasadas (não enviadas, agendadas há mais de 7 dias)' })
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  atrasado?: boolean;
}

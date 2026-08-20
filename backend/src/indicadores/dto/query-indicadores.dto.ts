import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

export class QueryIndicadoresDto {
  @ApiPropertyOptional({ description: 'Filtra registros com dataRegistro >= dataInicio' })
  @IsOptional()
  @IsDateString()
  dataInicio?: string;

  @ApiPropertyOptional({ description: 'Filtra registros com dataRegistro <= dataFim' })
  @IsOptional()
  @IsDateString()
  dataFim?: string;
}

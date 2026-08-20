import { ApiPropertyOptional } from '@nestjs/swagger';
import { EstudoStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryEstudoDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Busca por nome ou protocolo' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: EstudoStatus })
  @IsOptional()
  @IsEnum(EstudoStatus)
  status?: EstudoStatus;
}

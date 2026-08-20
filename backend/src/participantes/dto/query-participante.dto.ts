import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class QueryParticipanteDto extends PaginationQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  estudoId?: string;

  @ApiPropertyOptional({ description: 'Busca por código do participante' })
  @IsOptional()
  @IsString()
  search?: string;
}

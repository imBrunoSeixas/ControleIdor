import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateParticipanteDto {
  @ApiProperty({ example: 'E0704004' })
  @IsString()
  @IsNotEmpty()
  codigoParticipante: string;

  @ApiProperty()
  @IsUUID()
  estudoId: string;
}

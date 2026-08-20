import { PartialType } from '@nestjs/swagger';
import { CreateEstudoDto } from './create-estudo.dto';

export class UpdateEstudoDto extends PartialType(CreateEstudoDto) {}

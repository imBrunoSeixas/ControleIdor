import { PartialType } from '@nestjs/swagger';
import { CreateRegistroAmostraDto } from './create-registro-amostra.dto';

export class UpdateRegistroAmostraDto extends PartialType(CreateRegistroAmostraDto) {}

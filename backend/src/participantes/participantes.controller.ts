import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { ParticipantesService } from './participantes.service';
import { CreateParticipanteDto } from './dto/create-participante.dto';
import { UpdateParticipanteDto } from './dto/update-participante.dto';
import { QueryParticipanteDto } from './dto/query-participante.dto';

@ApiTags('participantes')
@ApiBearerAuth()
@Controller('participantes')
export class ParticipantesController {
  constructor(private readonly participantesService: ParticipantesService) {}

  @Post()
  @Roles(Role.ADMIN, Role.COORDENADOR, Role.OPERADOR)
  create(@Body() dto: CreateParticipanteDto) {
    return this.participantesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryParticipanteDto) {
    return this.participantesService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.participantesService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.COORDENADOR, Role.OPERADOR)
  update(@Param('id') id: string, @Body() dto: UpdateParticipanteDto) {
    return this.participantesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.COORDENADOR)
  remove(@Param('id') id: string) {
    return this.participantesService.remove(id);
  }
}

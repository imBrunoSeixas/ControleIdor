import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { EstudosService } from './estudos.service';
import { CreateEstudoDto } from './dto/create-estudo.dto';
import { UpdateEstudoDto } from './dto/update-estudo.dto';
import { QueryEstudoDto } from './dto/query-estudo.dto';

@ApiTags('estudos')
@ApiBearerAuth()
@Controller('estudos')
export class EstudosController {
  constructor(private readonly estudosService: EstudosService) {}

  @Post()
  @Roles(Role.ADMIN, Role.COORDENADOR)
  create(@Body() dto: CreateEstudoDto) {
    return this.estudosService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryEstudoDto) {
    return this.estudosService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.estudosService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.COORDENADOR)
  update(@Param('id') id: string, @Body() dto: UpdateEstudoDto) {
    return this.estudosService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.COORDENADOR)
  remove(@Param('id') id: string) {
    return this.estudosService.remove(id);
  }
}

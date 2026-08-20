import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthenticatedUser } from '../auth/types';
import { RegistrosAmostraService } from './registros-amostra.service';
import { gerarCsvModeloImportacao } from './registros-amostra-csv.util';
import { CreateRegistroAmostraDto } from './dto/create-registro-amostra.dto';
import { UpdateRegistroAmostraDto } from './dto/update-registro-amostra.dto';
import { QueryRegistroAmostraDto } from './dto/query-registro-amostra.dto';

@ApiTags('registros-amostra')
@ApiBearerAuth()
@Controller('registros-amostra')
export class RegistrosAmostraController {
  constructor(private readonly registrosAmostraService: RegistrosAmostraService) {}

  @Post()
  @Roles(Role.ADMIN, Role.COORDENADOR, Role.OPERADOR)
  create(@Body() dto: CreateRegistroAmostraDto, @CurrentUser() user: AuthenticatedUser) {
    return this.registrosAmostraService.create(dto, user.id);
  }

  @Get('export')
  async exportar(@Query() query: QueryRegistroAmostraDto, @Res({ passthrough: true }) res: Response) {
    const csv = await this.registrosAmostraService.exportarCsv(query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="registros-amostra.csv"');
    return csv;
  }

  @Get('modelo-importacao')
  @Roles(Role.ADMIN, Role.COORDENADOR)
  modeloImportacao(@Res({ passthrough: true }) res: Response) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="modelo-importacao-amostras.csv"');
    return gerarCsvModeloImportacao();
  }

  @Post('importar')
  @Roles(Role.ADMIN, Role.COORDENADOR)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('arquivo'))
  importar(@UploadedFile() arquivo: Express.Multer.File, @CurrentUser() user: AuthenticatedUser) {
    if (!arquivo) throw new BadRequestException('Nenhum arquivo enviado');
    return this.registrosAmostraService.importarPlanilha(arquivo.buffer, arquivo.originalname, user.id);
  }

  @Get()
  findAll(@Query() query: QueryRegistroAmostraDto) {
    return this.registrosAmostraService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.registrosAmostraService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.COORDENADOR, Role.OPERADOR)
  update(@Param('id') id: string, @Body() dto: UpdateRegistroAmostraDto) {
    return this.registrosAmostraService.update(id, dto);
  }

  @Delete(':id')
  @Roles(Role.ADMIN, Role.COORDENADOR)
  remove(@Param('id') id: string) {
    return this.registrosAmostraService.remove(id);
  }
}

import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IndicadoresService } from './indicadores.service';
import { QueryIndicadoresDto } from './dto/query-indicadores.dto';

@ApiTags('indicadores')
@ApiBearerAuth()
@Controller()
export class IndicadoresController {
  constructor(private readonly indicadoresService: IndicadoresService) {}

  @Get('dashboard/resumo')
  resumo(@Query() query: QueryIndicadoresDto) {
    return this.indicadoresService.resumo(query);
  }

  @Get('indicadores/diario')
  diario(@Query() query: QueryIndicadoresDto) {
    return this.indicadoresService.diario(query);
  }

  @Get('indicadores/mensal')
  mensal(@Query() query: QueryIndicadoresDto) {
    return this.indicadoresService.mensal(query);
  }

  @Get('indicadores/por-estudo')
  porEstudo(@Query() query: QueryIndicadoresDto) {
    return this.indicadoresService.porEstudo(query);
  }

  @Get('indicadores/por-courier')
  porCourier(@Query() query: QueryIndicadoresDto) {
    return this.indicadoresService.porCourier(query);
  }
}

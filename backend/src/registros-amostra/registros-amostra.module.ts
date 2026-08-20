import { Module } from '@nestjs/common';
import { RegistrosAmostraController } from './registros-amostra.controller';
import { RegistrosAmostraService } from './registros-amostra.service';

@Module({
  controllers: [RegistrosAmostraController],
  providers: [RegistrosAmostraService],
  exports: [RegistrosAmostraService],
})
export class RegistrosAmostraModule {}

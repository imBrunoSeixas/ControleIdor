import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { SupabaseModule } from './supabase/supabase.module';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { EstudosModule } from './estudos/estudos.module';
import { CouriersModule } from './couriers/couriers.module';
import { ParticipantesModule } from './participantes/participantes.module';
import { RegistrosAmostraModule } from './registros-amostra/registros-amostra.module';
import { IndicadoresModule } from './indicadores/indicadores.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    SupabaseModule,
    AuthModule,
    UsuariosModule,
    EstudosModule,
    CouriersModule,
    ParticipantesModule,
    RegistrosAmostraModule,
    IndicadoresModule,
  ],
})
export class AppModule {}

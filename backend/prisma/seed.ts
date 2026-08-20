import { PrismaClient, EstudoStatus, StatusEmbarque, TipoTransporte } from '@prisma/client';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { calcularLeadTimeDias, calcularQtdAwb } from '../src/registros-amostra/registros-amostra.utils';

dotenv.config();

const prisma = new PrismaClient();

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'seixasbru@gmail.com';
const ADMIN_NOME = process.env.SEED_ADMIN_NOME ?? 'Bruno Seixas';

async function buscarUsuarioAdminNoSupabase(email: string) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !serviceKey || serviceKey === 'your-service-role-key') {
    throw new Error(
      'SUPABASE_URL / SUPABASE_SERVICE_KEY não configurados em backend/.env. ' +
        'Preencha com os valores de Project Settings > API antes de rodar o seed.',
    );
  }

  const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

  let page = 1;
  const perPage = 200;
  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < perPage) break;
    page += 1;
  }

  throw new Error(
    `Nenhum usuário com e-mail "${email}" encontrado no Supabase Auth. ` +
      'Crie-o em Authentication > Users no painel do Supabase antes de rodar o seed.',
  );
}

async function main() {
  const adminAuthUser = await buscarUsuarioAdminNoSupabase(ADMIN_EMAIL);

  await prisma.usuario.upsert({
    where: { id: adminAuthUser.id },
    update: { nome: ADMIN_NOME, email: ADMIN_EMAIL, role: 'ADMIN', ativo: true },
    create: { id: adminAuthUser.id, nome: ADMIN_NOME, email: ADMIN_EMAIL, role: 'ADMIN', ativo: true },
  });
  console.log(`Usuário ADMIN provisionado: ${ADMIN_EMAIL}`);

  const couriers = [
    { nome: 'Marken', contato: 'ops@marken.com' },
    { nome: 'DHL', contato: 'clinical@dhl.com' },
    { nome: 'World Courier', contato: 'support@worldcourier.com' },
    { nome: 'FedEx', contato: 'clinical.trials@fedex.com' },
  ];
  for (const courier of couriers) {
    await prisma.courier.upsert({
      where: { nome: courier.nome },
      update: {},
      create: courier,
    });
  }
  console.log(`${couriers.length} couriers de exemplo provisionados`);

  const estudos = [
    { nome: 'SoundTrack B', protocolo: 'D7404C00001', status: EstudoStatus.ATIVO },
    { nome: 'Monumental-3', protocolo: 'M0300400002', status: EstudoStatus.ATIVO },
    { nome: 'Horizon-9', protocolo: 'H0900100003', status: EstudoStatus.PAUSADO },
  ];
  for (const estudo of estudos) {
    const existing = await prisma.estudo.findFirst({ where: { protocolo: estudo.protocolo } });
    if (!existing) await prisma.estudo.create({ data: estudo });
  }
  console.log(`${estudos.length} estudos de exemplo provisionados`);

  // Participantes de exemplo
  const estudosCriados = await prisma.estudo.findMany();
  const participantesPorEstudo: Record<string, string[]> = {};
  for (const estudo of estudosCriados) {
    const prefixo = estudo.protocolo.slice(0, 2).toUpperCase();
    const codigos = [1, 2, 3, 4].map((n) => `${prefixo}${String(n).padStart(4, '0')}`);
    const ids: string[] = [];
    for (const codigo of codigos) {
      const participante = await prisma.participante.upsert({
        where: { estudoId_codigoParticipante: { estudoId: estudo.id, codigoParticipante: codigo } },
        update: {},
        create: { estudoId: estudo.id, codigoParticipante: codigo },
      });
      ids.push(participante.id);
    }
    participantesPorEstudo[estudo.id] = ids;
  }
  console.log(`${Object.values(participantesPorEstudo).flat().length} participantes de exemplo provisionados`);

  // Registros de amostra de exemplo (só gera se o banco ainda não tiver nenhum)
  const totalRegistrosExistentes = await prisma.registroAmostra.count();
  if (totalRegistrosExistentes === 0) {
    const couriersCriados = await prisma.courier.findMany();
    const visitas = ['Screening', 'C1D1', 'C2D1', 'C3D1', 'C4D1', 'EOT'];
    const tipos = [
      TipoTransporte.AMBIENTE,
      TipoTransporte.REFRIGERADA,
      TipoTransporte.CONGELADO,
      TipoTransporte.AMBIENTE_CONGELADO,
    ];

    let contador = 0;
    const hoje = new Date();
    for (const estudo of estudosCriados) {
      for (const participanteId of participantesPorEstudo[estudo.id]) {
        for (let i = 0; i < 3; i++) {
          const diasAtras = 5 + ((contador * 2) % 55);
          const dataAgendamento = new Date(hoje);
          dataAgendamento.setDate(hoje.getDate() - diasAtras);

          const cicloStatus = contador % 3;
          const statusEmbarque =
            cicloStatus === 0
              ? StatusEmbarque.ENVIADO
              : cicloStatus === 1
                ? StatusEmbarque.PENDENTE
                : StatusEmbarque.NAO_ENVIADO;

          const dataColeta = new Date(dataAgendamento);

          let dataEmbarque: Date | null = null;
          let courierId: string | null = null;
          if (statusEmbarque === StatusEmbarque.ENVIADO) {
            dataEmbarque = new Date(dataColeta);
            dataEmbarque.setDate(dataColeta.getDate() + 1 + (contador % 4));
            courierId = couriersCriados[contador % couriersCriados.length].id;
          }
          const awb = `LC: 620X${100000 + contador}`;

          const accessionNumber =
            contador % 4 === 0 ? `AC${1000 + contador}/AC${1001 + contador}` : `AC${1000 + contador}`;

          await prisma.registroAmostra.create({
            data: {
              dataRegistro: dataAgendamento,
              participanteId,
              estudoId: estudo.id,
              visita: visitas[contador % visitas.length],
              accessionNumber,
              awb,
              qtdAwb: calcularQtdAwb(accessionNumber, awb),
              dataAgendamento,
              dataColeta,
              tipoTransporte: tipos[contador % tipos.length],
              dataEmbarque,
              courierId,
              statusEmbarque,
              leadTimeDias: calcularLeadTimeDias(dataColeta, dataEmbarque),
              observacoes: contador % 7 === 0 ? 'Paciente não ciclou' : null,
              criadoPorId: adminAuthUser.id,
            },
          });
          contador += 1;
        }
      }
    }
    console.log(`${contador} registros de amostra de exemplo provisionados`);
  } else {
    console.log(`Já existem ${totalRegistrosExistentes} registros de amostra, pulando geração de exemplo`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

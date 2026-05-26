import { Client } from 'pg';
import { PrismaClient } from '@prisma/client';
import iconv from 'iconv-lite';

const prisma = new PrismaClient();

const remoteConfig = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function syncIntervencoes() {
  console.log('🚀 Iniciando Sincronização de Intervenções...');
  const pg = new Client(remoteConfig);
  await pg.connect();
  
  console.log('✅ Conectado ao servidor legado PostgreSQL.\n');

  const decodeHex = (hex) => {
    if (!hex) return '';
    try {
      const buf = Buffer.from(hex, 'hex');
      return iconv.decode(buf, 'iso-8859-1').trim();
    } catch {
      return '';
    }
  };

  try {
    // Buscar OS válidas do SQLite e funcionários válidos
    const validOsIds = new Set((await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } })).map(r => r.co_seq_ordem_servico));
    const validFuncIds = new Set((await prisma.tb_funcionario.findMany({ select: { co_seq_funcionario: true } })).map(r => r.co_seq_funcionario));

    console.log(`Verificando ordens de serviço válidas: ${validOsIds.size} encontradas.`);

    // Consultar intervenções para as OS que já existem (acima de 2020)
    // Para simplificar, vou puxar as intervenções e inserir condicionalmente no Node.
    const res = await pg.query(`
      SELECT 
        co_seq_intervencao,
        co_ordem_servico,
        co_funcionario,
        dt_intervencao,
        hr_inicio,
        hr_fim,
        nu_deslocamento,
        encode(convert_to(COALESCE(ds_observacao, ''), 'LATIN1'), 'hex') as ds_observacao_hex,
        st_concluido
      FROM dbmanatus.tb_intervencao
      ORDER BY co_seq_intervencao ASC
    `);

    console.log(`Encontradas ${res.rows.length} intervenções no PgSQL...`);

    const BATCH_SIZE = 500;
    let ok = 0, fail = 0;

    for (let i = 0; i < res.rows.length; i += BATCH_SIZE) {
      const batch = res.rows.slice(i, i + BATCH_SIZE);
      const promises = batch.map(async (r) => {
        try {
          if (!validOsIds.has(r.co_ordem_servico)) {
            // we don't import interventions for OS we don't have
            return;
          }
          if (!validFuncIds.has(r.co_funcionario)) {
            // maybe default to a system admin if employee was deleted, but usually we skip or set null.
            // schema says co_funcionario Int is required. we skip.
            return;
          }

          const obsFixed = decodeHex(r.ds_observacao_hex);

          await prisma.tb_intervencao.upsert({
            where: { co_seq_intervencao: r.co_seq_intervencao },
            update: {
              co_ordem_servico: r.co_ordem_servico,
              co_funcionario: r.co_funcionario,
              dt_intervencao: r.dt_intervencao,
              hr_inicio: r.hr_inicio,
              hr_fim: r.hr_fim,
              nu_deslocamento: r.nu_deslocamento,
              ds_observacao: obsFixed,
              st_concluido: r.st_concluido || 'N'
            },
            create: {
              co_seq_intervencao: r.co_seq_intervencao,
              co_ordem_servico: r.co_ordem_servico,
              co_funcionario: r.co_funcionario,
              dt_intervencao: r.dt_intervencao,
              hr_inicio: r.hr_inicio,
              hr_fim: r.hr_fim,
              nu_deslocamento: r.nu_deslocamento,
              ds_observacao: obsFixed,
              st_concluido: r.st_concluido || 'N'
            }
          });
          ok++;
        } catch (err) {
          // fail silently for duplicates or odd constraint issues, just count
          fail++;
        }
      });

      await Promise.all(promises);
      process.stdout.write(`\r  Progresso: ${Math.min(i + BATCH_SIZE, res.rows.length)}/${res.rows.length} (OK: ${ok}, Falhas: ${fail})`);
    }

    console.log(`\n✅ Sincronização de intervenções concluída! Inseridas/Atualizadas: ${ok}`);
  } catch (error) {
    console.error('Erro geral:', error);
  } finally {
    await pg.end();
    await prisma.$disconnect();
  }
}

syncIntervencoes().catch(console.error);

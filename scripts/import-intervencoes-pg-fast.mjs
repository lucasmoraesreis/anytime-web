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

async function syncIntervencoesFast() {
  console.log('🚀 Iniciando Sincronização FAST de Intervenções (Somente 2026)...');
  const pg = new Client(remoteConfig);
  await pg.connect();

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
    const validOsIds = new Set((await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } })).map(r => r.co_seq_ordem_servico));
    const validFuncIds = new Set((await prisma.tb_funcionario.findMany({ select: { co_seq_funcionario: true } })).map(r => r.co_seq_funcionario));

    const res = await pg.query(`
      SELECT 
        i.co_seq_intervencao,
        i.co_ordem_servico,
        i.co_funcionario,
        i.dt_intervencao,
        i.hr_inicio,
        i.hr_fim,
        i.nu_deslocamento,
        encode(convert_to(COALESCE(i.ds_observacao, ''), 'LATIN1'), 'hex') as ds_observacao_hex,
        i.st_concluido
      FROM dbmanatus.tb_intervencao i
      JOIN dbmanatus.tb_ordem_servico o ON i.co_ordem_servico = o.co_seq_ordem_servico
      WHERE o.nu_chamado LIKE '%2026'
    `);

    console.log(`Encontradas ${res.rows.length} intervenções para OS 2026 no PgSQL...`);

    const BATCH_SIZE = 500;
    let ok = 0, fail = 0;

    for (let i = 0; i < res.rows.length; i += BATCH_SIZE) {
      const batch = res.rows.slice(i, i + BATCH_SIZE);
      const promises = batch.map(async (r) => {
        try {
          if (!validOsIds.has(r.co_ordem_servico)) return fail++;
          if (!validFuncIds.has(r.co_funcionario)) return fail++;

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
        } catch (err) { fail++; }
      });
      await Promise.all(promises);
    }

    console.log(`\n✅ Sincronização FAST de intervenções concluída! Inseridas/Atualizadas: ${ok}`);
  } catch (error) {
    console.error('Erro geral:', error);
  } finally {
    await pg.end();
    await prisma.$disconnect();
  }
}

syncIntervencoesFast().catch(console.error);

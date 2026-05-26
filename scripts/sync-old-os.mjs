import { Client } from 'pg';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const remoteConfig = {
  user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
};

async function syncOldOS() {
  console.log('🚀 Iniciando Sincronização de O.S. Antigas (2007 - 2019)...');
  const pg = new Client(remoteConfig);
  await pg.connect();
  
  // SOLUÇÃO DE CODIFICAÇÃO
  await pg.query("SET client_encoding TO 'LATIN1'");

  const fixMangled = (text) => {
    if (!text || typeof text !== 'string') return text;
    // Remove characters that represent failed decoding or act as wildcards
    let t = text.replace(/\uFFFD/g, ''); 
    
    return t
      .replace(/criao/gi, 'criação')
      .replace(/usurio/gi, 'usuário')
      .replace(/mquina/gi, 'máquina')
      .replace(/configurao/gi, 'configuração')
      .replace(/est /g, 'está ')
      .replace(/Brulio/g, 'Bráulio')
      .replace(/instalao/gi, 'instalação')
      .replace(/ateno/gi, 'atenção')
      .replace(/atualizao/gi, 'atualização')
      .replace(/vizinhança/gi, 'vizinhança')
      .replace(/manuteno/gi, 'manutenção');
  };

  try {
    const existingOS = new Set((await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } })).map(r => r.co_seq_ordem_servico));
    const validClientIds = new Set((await prisma.tb_pessoa_juridica.findMany({ select: { co_seq_pessoa_juridica: true } })).map(r => r.co_seq_pessoa_juridica));
    const validFuncIds = new Set((await prisma.tb_funcionario.findMany({ select: { co_seq_funcionario: true } })).map(r => r.co_seq_funcionario));
    const validTipoIds = new Set((await prisma.tb_tipo_servico.findMany({ select: { co_seq_tipo_servico: true } })).map(r => r.co_seq_tipo_servico));

    console.log('📦 Buscando registros remotos (2007-2019)...');
    const resOS = await pg.query('SELECT * FROM dbmanatus.tb_ordem_servico WHERE extract(year from dt_inicio) < 2020 ORDER BY dt_inicio ASC');
    console.log(`Encontrados ${resOS.rows.length} registros no servidor.`);

    let osInserted = 0, osUpdated = 0, osSkipped = 0;
    const BATCH_SIZE_UPSERT = 500;

    for (let i = 0; i < resOS.rows.length; i += BATCH_SIZE_UPSERT) {
      const batch = resOS.rows.slice(i, i + BATCH_SIZE_UPSERT);
      const promises = batch.map(async (r) => {
        try {
          const dtInicio = r.dt_inicio;
          const year = dtInicio ? new Date(dtInicio).getFullYear() : null;

          // Validação básica
          if (!year || year < 1990 || year > 2020) {
            osSkipped++;
            return;
          }

          let status = r.st_resolvido || 'N';
          if (!['N','S','E'].includes(status)) status = 'N';
          
          const nuChamado = r.nu_chamado || `${r.co_seq_ordem_servico}/${year}`;

          await prisma.tb_ordem_servico.upsert({
            where: { co_seq_ordem_servico: r.co_seq_ordem_servico },
            update: {
              st_resolvido: status,
              dt_fechamento: r.dt_hr_conclusao || r.dt_fechamento,
              ds_problema: fixMangled(r.ds_problema),
              co_tecnico_responsavel: r.co_tecnico_responsavel && validFuncIds.has(r.co_tecnico_responsavel) ? r.co_tecnico_responsavel : null,
            },
            create: {
              co_seq_ordem_servico: r.co_seq_ordem_servico,
              nu_chamado: fixMangled(nuChamado),
              dt_inicio: dtInicio,
              dt_fechamento: r.dt_hr_conclusao || r.dt_fechamento,
              ds_problema: fixMangled(r.ds_problema),
              st_resolvido: status,
              co_cliente: r.co_cliente && validClientIds.has(r.co_cliente) ? r.co_cliente : null,
              co_tecnico_responsavel: r.co_tecnico_responsavel && validFuncIds.has(r.co_tecnico_responsavel) ? r.co_tecnico_responsavel : null,
              co_tipo_servico: r.co_tipo_servico && validTipoIds.has(r.co_tipo_servico) ? r.co_tipo_servico : null,
            }
          });

          if (existingOS.has(r.co_seq_ordem_servico)) {
            osUpdated++;
          } else {
            osInserted++;
          }
        } catch (err) {
          osSkipped++;
        }
      });

      await Promise.all(promises);
      if (i % 1000 === 0 || i + BATCH_SIZE_UPSERT >= resOS.rows.length) {
        process.stdout.write(`\r   Progresso: ${Math.min(i + BATCH_SIZE_UPSERT, resOS.rows.length)}/${resOS.rows.length} (Novos: ${osInserted}, Atualizados: ${osUpdated}, Pulados: ${osSkipped})`);
      }
    }
    console.log(`\n✅ Sincronização histórica concluída!`);
    console.log(`   - Novos: ${osInserted}`);
    console.log(`   - Atualizados: ${osUpdated}`);
    console.log(`   - Pulados: ${osSkipped}`);

  } finally {
    await pg.end();
    await prisma.$disconnect();
  }
}

syncOldOS().catch(console.error);

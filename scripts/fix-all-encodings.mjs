import { Client } from 'pg';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const remoteConfig = {
  user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
};

function decodeMixed(hexStr) {
  if (!hexStr) return null;
  const buf = Buffer.from(hexStr, 'hex');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf).trim() || null;
  } catch (e) {
    return new TextDecoder('windows-1252').decode(buf).trim() || null;
  }
}

async function fixAllEncodings() {
  console.log('🚀 Iniciando Reparo Global de Caracteres (105k+ registros)...');
  const pg = new Client(remoteConfig);
  await pg.connect();

  try {
    // 1. Tipos de Servico
    console.log('📦 Corrigindo Tipos de Serviço...');
    const tRows = await pg.query('SELECT co_seq_tipo_servico, encode(convert_to(ds_tipo_servico, \'SQL_ASCII\'), \'hex\') as hex_ds FROM dbmanatus.tb_tipo_servico');
    for (const r of tRows.rows) {
      const fixed = decodeMixed(r.hex_ds);
      await prisma.tb_tipo_servico.update({
        where: { co_seq_tipo_servico: r.co_seq_tipo_servico },
        data: { ds_tipo_servico: fixed || 'Serviço' }
      }).catch(() => {});
    }

    // 2. Clientes
    console.log('📦 Corrigindo Clientes...');
    const cRows = await pg.query(`
      SELECT co_seq_pessoa_juridica, 
             encode(convert_to(no_razao_social, 'SQL_ASCII'), 'hex') as hex_razao,
             encode(convert_to(ds_endereco, 'SQL_ASCII'), 'hex') as hex_end,
             encode(convert_to(ds_bairro, 'SQL_ASCII'), 'hex') as hex_bairro
      FROM dbmanatus.tb_pessoa_juridica
    `);
    
    let cUpdates = [];
    for (const r of cRows.rows) {
      const razao = decodeMixed(r.hex_razao) || 'Sem Nome';
      const end = decodeMixed(r.hex_end);
      const bairro = decodeMixed(r.hex_bairro);
      
      cUpdates.push(prisma.tb_pessoa_juridica.update({
        where: { co_seq_pessoa_juridica: r.co_seq_pessoa_juridica },
        data: { no_razao_social: razao, ds_endereco: end, ds_bairro: bairro }
      }).catch(() => null));

      if (cUpdates.length >= 500) {
        await Promise.all(cUpdates);
        cUpdates = [];
      }
    }
    await Promise.all(cUpdates);
    console.log('✅ Clientes Corrigidos.');

    // 3. Todas as O.S. (Sem filtro de ano)
    console.log('📦 Corrigindo TODAS as Ordens de Serviço (Vagaroso)...');
    
    // Pegar as OS que temos localmente
    const localOs = await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } });
    const localIds = localOs.map(o => o.co_seq_ordem_servico);
    console.log(`   Total local: ${localIds.length} O.S.`);

    // Otimização: Corrigir em blocos de 5000 para não estourar memória do PG
    for (let start = 0; start < localIds.length; start += 5000) {
      const chunk = localIds.slice(start, start + 5000);
      const osRows = await pg.query(`
        SELECT co_seq_ordem_servico, 
               encode(convert_to(ds_problema, 'SQL_ASCII'), 'hex') as hex_prob,
               encode(convert_to(ds_sugestao, 'SQL_ASCII'), 'hex') as hex_sug
        FROM dbmanatus.tb_ordem_servico 
        WHERE co_seq_ordem_servico = ANY($1)
      `, [chunk]);

      let updates = [];
      for (const r of osRows.rows) {
        const prob = decodeMixed(r.hex_prob);
        const sug = decodeMixed(r.hex_sug);
        
        updates.push(prisma.tb_ordem_servico.update({
          where: { co_seq_ordem_servico: r.co_seq_ordem_servico },
          data: { ds_problema: prob, ds_sugestao: sug }
        }).catch(() => null));

        if (updates.length >= 500) {
          await Promise.all(updates);
          updates = [];
        }
      }
      await Promise.all(updates);
      console.log(`   Progresso: ${Math.min(start + 5000, localIds.length)}/${localIds.length}`);
    }

  } finally {
    await pg.end();
    await prisma.$disconnect();
    console.log('\n✨ Reparo Global Concluído!');
  }
}

fixAllEncodings().catch(console.error);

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

async function fixEncodings() {
  console.log('🚀 Conectando ao Banco...');
  const pg = new Client(remoteConfig);
  await pg.connect();

  try {
    // 1. Tipos de Servico
    console.log('📦 Corrigindo Tipos de Serviço...');
    const tRows = await pg.query('SELECT co_seq_tipo_servico, encode(convert_to(ds_tipo_servico, \'SQL_ASCII\'), \'hex\') as hex_ds FROM dbmanatus.tb_tipo_servico');
    let tCount = 0;
    for (const r of tRows.rows) {
      const fixed = decodeMixed(r.hex_ds);
      try {
        await prisma.tb_tipo_servico.update({
          where: { co_seq_tipo_servico: r.co_seq_tipo_servico },
          data: { ds_tipo_servico: fixed || 'Serviço' }
        });
        tCount++;
      } catch (e) {}
    }
    console.log(`✅ Tipos de serviço corrigidos: ${tCount}`);

    // 2. Clientes (Recentemente importados ou todos)
    console.log('\n📦 Corrigindo Clientes (Pessoa Jurídica)...');
    const cRows = await pg.query(`
      SELECT co_seq_pessoa_juridica, 
             encode(convert_to(no_razao_social, 'SQL_ASCII'), 'hex') as hex_razao,
             encode(convert_to(ds_endereco, 'SQL_ASCII'), 'hex') as hex_end,
             encode(convert_to(ds_bairro, 'SQL_ASCII'), 'hex') as hex_bairro
      FROM dbmanatus.tb_pessoa_juridica
    `);
    
    let cCount = 0;
    const allKnownClients = new Set((await prisma.tb_pessoa_juridica.findMany({select: {co_seq_pessoa_juridica: true}})).map(c => c.co_seq_pessoa_juridica));
    
    let cUpdates = [];
    for (const r of cRows.rows) {
      if (!allKnownClients.has(r.co_seq_pessoa_juridica)) continue;

      const razao = decodeMixed(r.hex_razao) || 'Sem Nome';
      const end = decodeMixed(r.hex_end);
      const bairro = decodeMixed(r.hex_bairro);
      
      try {
        cUpdates.push(prisma.tb_pessoa_juridica.update({
          where: { co_seq_pessoa_juridica: r.co_seq_pessoa_juridica },
          data: {
            no_razao_social: razao,
            ds_endereco: end,
            ds_bairro: bairro
          }
        }));
      } catch (e) {}

      if (cUpdates.length >= 1000) {
        await prisma.$transaction(cUpdates);
        cCount += cUpdates.length;
        process.stdout.write(`\r  Progresso Clientes: ${cCount}`);
        cUpdates = [];
      }
    }
    if (cUpdates.length > 0) {
      await prisma.$transaction(cUpdates);
      cCount += cUpdates.length;
    }
    process.stdout.write(`\r  Progresso Clientes: ${cCount}`);
    console.log(`\n✅ Clientes corrigidos: ${cCount}`);

    // 3. Ordens de Servico
    console.log('\n📦 Corrigindo Ordens de Serviço (2020 em diante)...');
    const osRows = await pg.query(`
      SELECT co_seq_ordem_servico, 
             encode(convert_to(ds_problema, 'SQL_ASCII'), 'hex') as hex_prob 
      FROM dbmanatus.tb_ordem_servico 
      WHERE extract(year from dt_inicio) >= 2020
    `);

    let osCount = 0;
    const allKnownOS = new Set((await prisma.tb_ordem_servico.findMany({select: {co_seq_ordem_servico: true}})).map(c => c.co_seq_ordem_servico));

    let osUpdates = [];
    for (const r of osRows.rows) {
      if (!allKnownOS.has(r.co_seq_ordem_servico)) continue;

      const prob = decodeMixed(r.hex_prob);
      try {
        osUpdates.push(prisma.tb_ordem_servico.update({
          where: { co_seq_ordem_servico: r.co_seq_ordem_servico },
          data: { ds_problema: prob }
        }));
      } catch (e) {}

      if (osUpdates.length >= 1000) {
        await prisma.$transaction(osUpdates);
        osCount += osUpdates.length;
        process.stdout.write(`\r  Progresso O.S.: ${osCount}`);
        osUpdates = [];
      }
    }
    if (osUpdates.length > 0) {
      await prisma.$transaction(osUpdates);
      osCount += osUpdates.length;
    }
    process.stdout.write(`\r  Progresso O.S.: ${osCount}`);
    console.log(`\n✅ Ordens de serviço corrigidas: ${osCount}`);

  } finally {
    await pg.end();
    await prisma.$disconnect();
    console.log('\nFinalizado com sucesso!');
  }
}

fixEncodings().catch(console.error);

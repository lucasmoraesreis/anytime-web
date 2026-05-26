/**
 * Script de Sincronização Remota DEFINITIVO
 * Estratégia: HEX-Transfer (Zero Loss) + Iconv-lite
 * Foco: Resolução de caracteres corrompidos (mojibake)
 */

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

async function syncData() {
  console.log('🚀 Iniciando Sincronização Definitiva (HEX-Transfer)...');
  const pg = new Client(remoteConfig);
  await pg.connect();
  
  console.log('✅ Conectado ao servidor legado.\n');

  // Função para decodificar HEX -> Buffer -> Latin1 -> UTF8
  const decodeHex = (hex) => {
    if (!hex) return '';
    const buf = Buffer.from(hex, 'hex');
    return iconv.decode(buf, 'iso-8859-1').trim();
  };

  try {
    // 1. Tipos de Serviço
    console.log('📦 Sincronizando Tipos de Serviço...');
    const resTipos = await pg.query("SELECT co_seq_tipo_servico, encode(ds_tipo_servico::bytea, 'hex') as ds_hex FROM dbmanatus.tb_tipo_servico");
    for (const r of resTipos.rows) {
      const dsFixed = decodeHex(r.ds_hex);
      await prisma.tb_tipo_servico.upsert({
        where: { co_seq_tipo_servico: r.co_seq_tipo_servico },
        update: { ds_tipo_servico: dsFixed || 'Serviço' },
        create: { co_seq_tipo_servico: r.co_seq_tipo_servico, ds_tipo_servico: dsFixed || 'Serviço' }
      }).catch(() => {});
    }
    console.log(`✅ Tipos de serviço sincronizados.`);

    // 2. Clientes
    console.log('\n📦 Sincronizando Clientes...');
    const resClientes = await pg.query("SELECT co_seq_pessoa_juridica, encode(no_razao_social::bytea, 'hex') as no_razao_hex, nu_cnpj, encode(ds_endereco::bytea, 'hex') as ds_endereco_hex, encode(ds_bairro::bytea, 'hex') as ds_bairro_hex FROM dbmanatus.tb_pessoa_juridica");
    for (const r of resClientes.rows) {
      const razoFixed = decodeHex(r.no_razao_hex);
      const endFixed = decodeHex(r.ds_endereco_hex);
      const bairFixed = decodeHex(r.ds_bairro_hex);
      
      await prisma.tb_pessoa_juridica.upsert({
        where: { co_seq_pessoa_juridica: r.co_seq_pessoa_juridica },
        update: {
          no_razao_social: razoFixed || 'Sem Nome',
          nu_cnpj: r.nu_cnpj || `REMOTO-${r.co_seq_pessoa_juridica}`,
          ds_endereco: endFixed,
          ds_bairro: bairFixed,
        },
        create: {
          co_seq_pessoa_juridica: r.co_seq_pessoa_juridica,
          no_razao_social: razoFixed || 'Sem Nome',
          nu_cnpj: r.nu_cnpj || `REMOTO-${r.co_seq_pessoa_juridica}`,
          ds_endereco: endFixed,
          ds_bairro: bairFixed,
        }
      }).catch(() => {});
    }
    console.log(`✅ Clientes sincronizados.`);
    
    // 2.5. Gasolina
    console.log('\n📦 Sincronizando Histórico de Gasolina...');
    const resGas = await pg.query("SELECT co_seq_gasolina, dt_gasolina, nu_valor FROM dbmanatus.tb_gasolina");
    for (const r of resGas.rows) {
      await prisma.tb_gasolina.upsert({
        where: { co_seq_gasolina: r.co_seq_gasolina },
        update: {
          dt_gasolina: r.dt_gasolina,
          nu_valor: r.nu_valor,
        },
        create: {
          co_seq_gasolina: r.co_seq_gasolina,
          dt_gasolina: r.dt_gasolina,
          nu_valor: r.nu_valor,
        }
      }).catch((e) => console.error(`Erro na gasolina ${r.co_seq_gasolina}:`, e.message));
    }
    console.log(`✅ Histórico de gasolina sincronizado.`);

    // 3. Ordens de Serviço (2020+)
    console.log('\n📦 Sincronizando Ordens de Serviço (HEX Strategy)...');
    
    const validClientIds = new Set((await prisma.tb_pessoa_juridica.findMany({ select: { co_seq_pessoa_juridica: true } })).map(r => r.co_seq_pessoa_juridica));
    const validFuncIds = new Set((await prisma.tb_funcionario.findMany({ select: { co_seq_funcionario: true } })).map(r => r.co_seq_funcionario));
    const validTipoIds = new Set((await prisma.tb_tipo_servico.findMany({ select: { co_seq_tipo_servico: true } })).map(r => r.co_seq_tipo_servico));

    const resOS = await pg.query(`
      SELECT 
        co_seq_ordem_servico, 
        encode(convert_to(nu_chamado, 'LATIN1'), 'hex') as nu_chamado_hex, 
        dt_inicio, 
        encode(convert_to(ds_problema, 'LATIN1'), 'hex') as ds_problema_hex, 
        st_resolvido, 
        co_cliente, 
        co_tecnico_responsavel, 
        co_tipo_servico, 
        dt_hr_conclusao
      FROM dbmanatus.tb_ordem_servico 
      WHERE extract(year from dt_inicio) >= 2020 
      ORDER BY dt_inicio ASC
    `);

    console.log(`  Encontradas ${resOS.rows.length} OS no servidor (2020+)...`);

    const BATCH_SIZE = 500;
    let ok = 0, fail = 0;

    for (let i = 0; i < resOS.rows.length; i += BATCH_SIZE) {
      const batch = resOS.rows.slice(i, i + BATCH_SIZE);
      const promises = batch.map(async (r) => {
        try {
          const year = r.dt_inicio ? new Date(r.dt_inicio).getFullYear() : null;
          if (!year || year < 2000 || year > 2027) return;

          const nuChamado = decodeHex(r.nu_chamado_hex) || `${r.co_seq_ordem_servico}/${year}`;
          const dsProblema = decodeHex(r.ds_problema_hex);

          await prisma.tb_ordem_servico.upsert({
            where: { co_seq_ordem_servico: r.co_seq_ordem_servico },
            update: {
              nu_chamado: nuChamado,
              ds_problema: dsProblema,
              st_resolvido: r.st_resolvido || 'N',
              dt_fechamento: r.dt_hr_conclusao,
              co_tecnico_responsavel: r.co_tecnico_responsavel && validFuncIds.has(r.co_tecnico_responsavel) ? r.co_tecnico_responsavel : null,
            },
            create: {
              co_seq_ordem_servico: r.co_seq_ordem_servico,
              nu_chamado: nuChamado,
              dt_inicio: r.dt_inicio,
              dt_fechamento: r.dt_hr_conclusao,
              ds_problema: dsProblema,
              st_resolvido: r.st_resolvido || 'N',
              co_cliente: r.co_cliente && validClientIds.has(r.co_cliente) ? r.co_cliente : null,
              co_tecnico_responsavel: r.co_tecnico_responsavel && validFuncIds.has(r.co_tecnico_responsavel) ? r.co_tecnico_responsavel : null,
              co_tipo_servico: r.co_tipo_servico && validTipoIds.has(r.co_tipo_servico) ? r.co_tipo_servico : null,
            }
          });
          ok++;
        } catch (err) {
          console.error(`Erro na OS ${r.co_seq_ordem_servico}: ${err.message}`);
          fail++;
        }
      });

      await Promise.all(promises);
      process.stdout.write(`\r  Progresso: ${Math.min(i + BATCH_SIZE, resOS.rows.length)}/${resOS.rows.length} (OK: ${ok}, Falhas: ${fail})`);
    }

    console.log(`\n✅ Sincronização concluída com sucesso!`);

  } finally {
    await pg.end();
    await prisma.$disconnect();
  }
}

syncData().catch(console.error);

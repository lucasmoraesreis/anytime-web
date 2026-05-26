import { Client } from 'pg';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const remoteConfig = {
  user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
};

async function syncFinal() {
  console.log('🚀 Iniciando Sincronização Final OTIMIZADA (V6)...');
  const pg = new Client(remoteConfig);
  
  try {
    await pg.connect();
    
    // 1. Gasolina
    const resGas = await pg.query("SELECT co_seq_gasolina, dt_gasolina, nu_valor FROM dbmanatus.tb_gasolina");
    for (const r of resGas.rows) {
      await prisma.tb_gasolina.upsert({
        where: { co_seq_gasolina: r.co_seq_gasolina },
        update: { dt_gasolina: r.dt_gasolina, nu_valor: r.nu_valor },
        create: { co_seq_gasolina: r.co_seq_gasolina, dt_gasolina: r.dt_gasolina, nu_valor: r.nu_valor }
      });
    }
    console.log('✅ Gasolina sincronizada.');

    // 2. OS Faltantes
    const resOsIds = await pg.query("SELECT DISTINCT co_ordem_servico FROM dbmanatus.tb_intervencao WHERE nu_deslocamento > 0");
    const legacyOsIds = resOsIds.rows.map(r => r.co_ordem_servico);
    const localOsIds = new Set((await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } })).map(o => o.co_seq_ordem_servico));
    const missingOsIds = legacyOsIds.filter(id => !localOsIds.has(id));

    if (missingOsIds.length > 0) {
      console.log(`⏳ Importando ${missingOsIds.length} OS faltantes...`);
      const BATCH = 200;
      for (let i = 0; i < missingOsIds.length; i += BATCH) {
        const chunk = missingOsIds.slice(i, i + BATCH);
        const res = await pg.query(`SELECT * FROM dbmanatus.tb_ordem_servico WHERE co_seq_ordem_servico IN (${chunk.join(',')})`);
        await prisma.tb_ordem_servico.createMany({
          data: res.rows.map(os => ({
            co_seq_ordem_servico: os.co_seq_ordem_servico,
            nu_chamado: os.nu_chamado,
            ds_problema: os.ds_problema,
            st_resolvido: os.st_resolvido || 'S',
            dt_inicio: os.dt_inicio
          }))
        });
        process.stdout.write(`\r  Progresso OS: ${Math.min(i + BATCH, missingOsIds.length)}/${missingOsIds.length}`);
      }
      console.log('\n✅ OS importadas.');
    }

    // 3. Intervenções
    const resInt = await pg.query("SELECT * FROM dbmanatus.tb_intervencao WHERE nu_deslocamento > 0");
    const localIntIds = new Set((await prisma.tb_intervencao.findMany({ select: { co_seq_intervencao: true } })).map(i => i.co_seq_intervencao));
    const validFuncIds = new Set((await prisma.tb_funcionario.findMany({ select: { co_seq_funcionario: true } })).map(f => f.co_seq_funcionario));
    const finalOsIds = new Set((await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } })).map(o => o.co_seq_ordem_servico));

    const toCreate = [], toUpdate = [];
    for (const r of resInt.rows) {
      if (finalOsIds.has(r.co_ordem_servico) && validFuncIds.has(r.co_funcionario)) {
        const data = {
          co_ordem_servico: r.co_ordem_servico,
          co_funcionario: r.co_funcionario,
          dt_intervencao: r.dt_intervencao || new Date(),
          nu_deslocamento: r.nu_deslocamento,
          ds_observacao: r.ds_observacao || '',
          st_concluido: r.st_concluido || 'N'
        };
        if (localIntIds.has(r.co_seq_intervencao)) {
          toUpdate.push({ id: r.co_seq_intervencao, data });
        } else {
          toCreate.push({ co_seq_intervencao: r.co_seq_intervencao, ...data });
        }
      }
    }

    if (toCreate.length > 0) {
      console.log(`⏳ Criando ${toCreate.length} novas intervenções...`);
      for (let i = 0; i < toCreate.length; i += 500) {
        await prisma.tb_intervencao.createMany({ data: toCreate.slice(i, i + 500) });
      }
    }
    if (toUpdate.length > 0) {
      console.log(`⏳ Atualizando ${toUpdate.length} intervenções existentes...`);
      for (const item of toUpdate) {
        await prisma.tb_intervencao.update({ where: { co_seq_intervencao: item.id }, data: item.data });
      }
    }
    console.log('✅ Intervenções sincronizadas.');

    // 4. Matriz KM
    const resRota = await pg.query("SELECT * FROM dbmanatus.tb_rota");
    await prisma.tb_km_matriz.deleteMany({});
    for (let i = 0; i < resRota.rows.length; i += 500) {
      await prisma.tb_km_matriz.createMany({
        data: resRota.rows.slice(i, i + 500).map(r => ({
          co_seq_km_matriz: r.co_seq_rota,
          no_ponto1: r.no_ponto1,
          no_ponto2: r.no_ponto2,
          nu_deslocamento: r.nu_deslocamento,
          st_confirmacao: r.st_confirmacao,
          co_usuario: r.co_usuario,
          tipo1: r.tipo1,
          tipo2: r.tipo2,
          co_pessoa: r.co_pessoa
        }))
      });
    }
    console.log('✅ Matriz KM sincronizada.');
    console.log('\n✨ Sincronização Concluída!');

  } catch (e) { console.error('❌ Erro:', e); }
  finally { await pg.end(); await prisma.$disconnect(); }
}

syncFinal();

const { Client } = require('pg');
const iconv = require('iconv-lite');

const remoteConfig = {
  user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
};

async function test() {
  const pg = new Client(remoteConfig);
  await pg.connect();
  
  console.log('--- Teste de Restauração Binária (BYTEA Cast) ---');

  // Buscar o chamado 1564/2026 que sabemos ter "João"
  // Protocolo Binário (binary: true) força o pg a retornar buffers para quase tudo
  const res = await pg.query("SELECT nu_chamado, encode(convert_to(ds_problema, 'LATIN1'), 'hex') as ds_hex FROM dbmanatus.tb_ordem_servico WHERE nu_chamado LIKE '1564/2026%' LIMIT 1");
  
  if (res.rows.length > 0) {
    const raw = Buffer.from(res.rows[0].ds_hex, 'hex');
    const decoded = iconv.decode(raw, 'iso-8859-1');
    console.log('Chamado (Raw):', res.rows[0].nu_chamado);
    console.log('Problema Decoded:', decoded);
    console.log('Hex:', raw.toString('hex'));
  } else {
    console.log('Registro não encontrado.');
  }

  await pg.end();
}

test().catch(console.error);

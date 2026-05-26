const { Client } = require('pg');

async function testEncoding() {
  const pg = new Client({
    user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
  });
  await pg.connect();
  const testFetch = await pg.query('SELECT nu_chamado, ds_problema FROM dbmanatus.tb_ordem_servico WHERE extract(year from dt_inicio) = 2026 AND ds_problema IS NOT NULL LIMIT 5');
  console.log("FETCH:", testFetch.rows);
  await pg.end();
}

testEncoding().catch(console.error);

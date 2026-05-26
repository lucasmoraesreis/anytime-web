const { Client } = require('pg');

async function testEncoding() {
  const pg = new Client({
    user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
  });
  await pg.connect();
  
  try {
    const testFetch = await pg.query('SELECT nu_chamado, ds_problema, encode(convert_to(ds_problema, \'SQL_ASCII\'), \'hex\') as hex_str FROM dbmanatus.tb_ordem_servico WHERE extract(year from dt_inicio) >= 2020 AND ds_problema IS NOT NULL LIMIT 5');
    console.log("convert_to SQL_ASCII worked!");
  } catch (e) {
    console.log("convert_to SQL_ASCII failed:", e.message);
  }

  await pg.end();
}

testEncoding().catch(console.error);

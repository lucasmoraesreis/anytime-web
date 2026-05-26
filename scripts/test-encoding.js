const { Client } = require('pg');

const remoteConfig = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function testEncoding() {
  const pg = new Client(remoteConfig);
  await pg.connect();
  const enc = await pg.query('SHOW server_encoding;');
  const clientEnc = await pg.query('SHOW client_encoding;');
  console.log("Server Encoding:", enc.rows[0]);
  console.log("Client Encoding:", clientEnc.rows[0]);

  // Test fetch
  const testFetch = await pg.query('SELECT ds_problema FROM dbmanatus.tb_ordem_servico WHERE ds_problema LIKE \'%ç%\' OR ds_problema LIKE \'%ã%\' LIMIT 1');
  console.log("With generic pg fetch:", testFetch.rows[0]);

  await pg.query("SET client_encoding TO 'LATIN1'");
  const testFetch2 = await pg.query('SELECT ds_problema FROM dbmanatus.tb_ordem_servico WHERE ds_problema LIKE \'%ç%\' OR ds_problema LIKE \'%ã%\' LIMIT 1');
  console.log("With LATIN1 setting:", testFetch2.rows[0]);
  
  await pg.end();
}

testEncoding().catch(console.error);

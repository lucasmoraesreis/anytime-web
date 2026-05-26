const { Client } = require('pg');

async function testEncoding() {
  const pg = new Client({
    user: 'postgres', host: '173.212.202.253', database: 'suporte', password: 'jano@1976', port: 5432,
  });
  await pg.connect();
  
  const testFetch = await pg.query('SELECT nu_chamado, ds_problema, encode(ds_problema::bytea, \'hex\') as hex_str FROM dbmanatus.tb_ordem_servico WHERE extract(year from dt_inicio) = 2026 AND ds_problema IS NOT NULL LIMIT 5');
  
  for (const row of testFetch.rows) {
    if (!row.hex_str) continue;
    const buf = Buffer.from(row.hex_str, 'hex');
    
    // Attempt decoding
    let decoded = '';
    try {
      // Decode as utf-8, but strictly. Node's Buffer.toString('utf8') is not strict, it inserts replacement character.
      // So we can use TextDecoder
      const decoder = new TextDecoder('utf-8', { fatal: true });
      decoded = decoder.decode(buf);
    } catch (e) {
      // If it throws, it means it's not valid UTF-8. Fallback to windows-1252
      const fallbackDecoder = new TextDecoder('windows-1252');
      decoded = fallbackDecoder.decode(buf);
    }
    
    console.log("Original `pg` string:", row.ds_problema);
    console.log("Fixed string:", decoded);
    console.log("---");
  }

  await pg.end();
}

testEncoding().catch(console.error);

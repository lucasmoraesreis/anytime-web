const { Client } = require('pg');

async function checkDb() {
  const clientConfig = {
    user: 'postgres',
    host: '173.212.202.253',
    database: 'suporte',
    password: 'jano@1976',
    port: 5432,
  };
  
  const client = new Client(clientConfig);
  try {
    await client.connect();
    console.log("Connected successfully as postgres to suporte DB!");
    
    // Contar total de OS ativas recentemente no banco de suporte remote
    const res = await client.query('SELECT COUNT(*) as count FROM dbmanatus.tb_ordem_servico WHERE extract(year from dt_inicio) >= 2026');
    console.log("Total OS em 2026 no servidor remoto:", res.rows[0].count);
    
    const count2 = await client.query('SELECT COUNT(*) as count FROM dbmanatus.tb_ordem_servico WHERE extract(year from dt_inicio) >= 2000');
    console.log("Total OS geral no servidor remoto:", count2.rows[0].count);

    await client.end();
  } catch (err) {
    console.log("Failed:", err.message);
  }
}

checkDb();

import { Client } from 'pg';

const remoteConfig = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function checkColumns() {
  const c = new Client(remoteConfig);
  await c.connect();
  
  const tables = ['tb_rota', 'tb_gasolina'];
  for (const table of tables) {
    console.log(`\nColumns for ${table}:`);
    const res = await c.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'dbmanatus' AND table_name = $1", [table]);
    res.rows.forEach(r => console.log(` - ${r.column_name} (${r.data_type})`));
  }

  await c.end();
}

checkColumns().catch(console.error);

import { Client } from 'pg';

const remoteConfig = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function findTables() {
  const c = new Client(remoteConfig);
  await c.connect();
  
  // List all tables in dbmanatus schema
  const res = await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'dbmanatus'");
  console.log("Tables in dbmanatus:");
  res.rows.forEach(r => console.log(` - ${r.table_name}`));

  // Specific check for routes and fuel
  const res2 = await c.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'dbmanatus' AND (table_name LIKE '%rota%' OR table_name LIKE '%gasolina%' OR table_name LIKE '%deslocamento%')");
  console.log("\nPotential targets:");
  res2.rows.forEach(r => console.log(` - ${r.table_name}`));

  await c.end();
}

findTables().catch(console.error);

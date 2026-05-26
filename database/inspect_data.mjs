import { Client } from 'pg';

const remoteConfig = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function inspectData() {
  const c = new Client(remoteConfig);
  await c.connect();
  
  console.log("--- SAMPLE tb_rota ---");
  const resRota = await c.query("SELECT * FROM dbmanatus.tb_rota ORDER BY co_seq_rota DESC LIMIT 5");
  console.table(resRota.rows);

  console.log("\n--- SAMPLE tb_gasolina ---");
  const resGas = await c.query("SELECT * FROM dbmanatus.tb_gasolina ORDER BY dt_gasolina DESC LIMIT 5");
  console.table(resGas.rows);

  await c.end();
}

inspectData().catch(console.error);

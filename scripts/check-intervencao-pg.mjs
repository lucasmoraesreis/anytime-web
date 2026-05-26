import { Client } from 'pg';

const remoteConfig = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function checkSchema() {
  const pg = new Client(remoteConfig);
  try {
    await pg.connect();
    const res = await pg.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'tb_intervencao' AND table_schema = 'dbmanatus'");
    console.log(res.rows);
  } catch (e) {
    console.error(e);
  } finally {
    await pg.end();
  }
}

checkSchema();

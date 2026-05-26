const { Client } = require('pg');

const config = {
  user: 'postgres',
  host: '173.212.202.253',
  database: 'suporte',
  password: 'jano@1976',
  port: 5432,
};

async function run() {
  const client = new Client(config);
  await client.connect();

  // tb_intervencao com KM - mostrar TODOS os registros
  console.log('=== INTERVENÇÕES COM DESLOCAMENTO ===');
  console.log('Total: 4253 registros (2007-2009), 71031 KM');
  console.log('');

  // Top 20 por tecnico
  const byTech = await client.query(`
    SELECT 
      p.no_pessoa as tecnico,
      count(*)::int as qty,
      sum(i.nu_deslocamento)::int as total_km
    FROM dbmanatus.tb_intervencao i
    JOIN dbmanatus.tb_funcionario f ON f.co_seq_funcionario = i.co_funcionario
    JOIN dbmanatus.tb_pessoa p ON p.co_seq_pessoa = f.co_pessoa
    WHERE i.nu_deslocamento > 0
    GROUP BY p.no_pessoa
    ORDER BY total_km DESC
    LIMIT 20
  `);
  console.log('Por Tecnico:');
  for (const r of byTech.rows) {
    console.log(`  ${r.tecnico}: ${r.qty} viagens, ${r.total_km} KM`);
  }

  // tb_rota - check structure
  console.log('\n=== tb_rota (ROTAS PRÉ-DEFINIDAS) ===');
  console.log('Total: 6104 rotas');
  
  // Summary stats of routes
  const routeStats = await client.query(`
    SELECT 
      count(*)::int as total,
      avg(nu_deslocamento)::numeric(10,1) as avg_km,
      min(nu_deslocamento)::int as min_km,
      max(nu_deslocamento)::int as max_km,
      sum(nu_deslocamento)::int as sum_km
    FROM dbmanatus.tb_rota
    WHERE nu_deslocamento > 0
  `);
  console.log('Stats:', JSON.stringify(routeStats.rows[0]));

  // Check if there's a relationship table between rota and intervencao/OS
  const relTables = await client.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'dbmanatus' 
    AND (column_name LIKE '%rota%' OR column_name LIKE '%deslocamento%')
    AND table_name != 'tb_rota'
    ORDER BY table_name
  `);
  console.log('\nColunas com "rota" ou "deslocamento" em outras tabelas:');
  for (const r of relTables.rows) {
    console.log(`  ${r.table_name}.${r.column_name}`);
  }

  await client.end();
}

run().catch(console.error);

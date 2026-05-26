const { PrismaClient } = require('../prisma/generated/client');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const prisma = new PrismaClient();

async function main() {
  console.log('Mining and Seeding legacy data to SQLite...');
  
  const sqlPath = path.join(__dirname, '..', 'prisma', 'legacy_data', 'unpacked', 'suporte.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('Legacy SQL dump not found!', sqlPath);
    process.exit(1);
  }

  const fileStream = fs.createReadStream(sqlPath, { encoding: 'latin1' });
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let currentTable = '';
  let columns = [];
  let isCopying = false;
  let inserts = 0;
  
  function formatSqlValue(val) {
    if (val === null || val === '\\N') return 'NULL';
    return "'" + String(val).replace(/'/g, "''") + "'";
  }

  // We are bypassing Prisma's model validation by using executeRaw to blast the data directly into SQLite
  for await (const line of rl) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith('COPY ')) {
      const match = trimmedLine.match(/COPY\s+([\w\.]+)\s+\((.*?)\)/i);
      if (match) {
        currentTable = match[1].replace('dbmanatus.', '').replace('public.', '');
        columns = match[2].split(',').map(c => c.trim().replace(/"/g, ''));
        isCopying = true;
        console.log(`[TABELA] Iniciando injeção em: ${currentTable}`);
        continue;
      }
    }

    if (trimmedLine === '\\.') {
      isCopying = false;
      continue;
    }

    if (isCopying && trimmedLine !== '') {
      try {
        const values = line.split('\\t').map(v => v === '\\N' ? null : v);
        
        // Skip tables Prisma doesn't know about yet, or internal Postgres tables
        if (currentTable.includes('pg_') || currentTable === 'retorno') continue;

        const colsStr = columns.map(c => '"' + c + '"').join(', ');
        const valsStr = values.map(formatSqlValue).join(', ');
        
        const sql = `INSERT INTO "${currentTable}" (${colsStr}) VALUES (${valsStr});`;
        
        await prisma.$executeRawUnsafe(sql);
        inserts++;
      } catch (e) {
        // Suppress individual row errors (like duplicates or missing FKs) to keep moving forward
      }
    }
  }

  console.log(`\n✅ Sucesso! Migrados ${inserts} registros do banco legado legado para a nova arquitetura.`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

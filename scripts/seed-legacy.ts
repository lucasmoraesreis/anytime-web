import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('Mining and Seeding legacy data...');
  const sqlPath = path.join(__dirname, '..', 'prisma', 'legacy_data', 'unpacked', 'suporte.sql');
  
  if (!fs.existsSync(sqlPath)) {
    console.error('Legacy SQL dump not found!');
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(sqlPath, 'latin1');
  const lines = sqlContent.split('\\n');
  
  let inserts = 0;
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.toUpperCase().startsWith('INSERT INTO')) {
      try {
        // Run raw inserts. Prisma $executeRawUnsafe can handle basic SQL inserts easily.
        await prisma.$executeRawUnsafe(trimmed);
        inserts++;
      } catch (e) {
        // Some inserts might fail due to SQLite syntax differences (e.g. true/false vs 1/0)
        // or foreign key constraints.
        console.warn('Failed to insert line:', trimmed.substring(0, 50) + '...', (e as Error).message);
      }
    }
  }

  console.log(`Successfully migrated ${inserts} records from legacy backup!`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

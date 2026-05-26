import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Atualizando Hierarquia de Problemas...');

  const sqlPath = path.join(process.cwd(), 'suporte_real.sql');
  const fileData = fs.readFileSync(sqlPath, 'latin1');
  const lines = fileData.split('\n');

  let inCat = false;
  let cols: string[] = [];
  const categoriasFromSQL: any[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.match(/^COPY\s+[A-Za-z0-9_.]*tb_categoria_problema\b.*\(/)) {
      inCat = true;
      const match = line.match(/\((.*?)\)/);
      if (match) {
        cols = match[1].split(',').map(c => c.trim());
      }
      continue;
    }
    if (inCat) {
      if (line === '\\.') {
        inCat = false;
        continue;
      }
      const values = line.split('\t');
      
      const id = parseInt(values[0]);
      const parentStr = values[1];
      const parentId = parentStr !== '\\N' ? parseInt(parentStr) : null;
      const name = values[2];

      if (parentId !== null && !isNaN(parentId)) {
        categoriasFromSQL.push({ id, parentId, name });
      }
    }
  }

  let updatedCount = 0;
  for (const c of categoriasFromSQL) {
    try {
      await prisma.tb_categoria_problema.update({
        where: { co_seq_categoria_problema: c.id },
        data: { co_categoria_problema: c.parentId }
      });
      updatedCount++;
    } catch (e) {
    }
  }

  console.log(`Sucesso: ${updatedCount} categorias atualizadas como filhos.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

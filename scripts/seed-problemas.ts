import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Extraindo Hierarquia de Problemas do SQL...');

  const sqlPath = path.join(process.cwd(), 'suporte_real.sql');
  if (!fs.existsSync(sqlPath)) {
    console.log('Arquivo suporte_real.sql não encontrado.');
    return;
  }

  const fileData = fs.readFileSync(sqlPath, 'latin1');
  const lines = fileData.split('\n');

  let inCat = false;
  let cols: string[] = [];
  const categoriasToInsert: any[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line.match(/^COPY\s+[A-Za-z0-init_.]*tb_categoria_problema\b.*\(/)) {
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
      const rec: any = {};
      cols.forEach((col, idx) => {
         let val = values[idx];
         rec[col] = (val === '\\N' || val === undefined) ? null : val;
      });
      categoriasToInsert.push({
        co_seq_categoria_problema: parseInt(rec['co_seq_categoria_problema']),
        co_categoria_problema: rec['co_categoria_problema'] ? parseInt(rec['co_categoria_problema']) : null,
        ds_categoria_problema: rec['ds_categoria_problema']
      });
    }
  }

  console.log(`Encontrados ${categoriasToInsert.length} itens na hierarquia!`);

  let count = 0;
  
  // Insert parents first
  const parents = categoriasToInsert.filter(c => !c.co_categoria_problema);
  for (const p of parents) {
    const exist = await prisma.tb_categoria_problema.findUnique({
      where: { co_seq_categoria_problema: p.co_seq_categoria_problema }
    });
    if (!exist) {
      await prisma.tb_categoria_problema.create({
        data: p
      });
      count++;
    }
  }

  // Insert children
  const children = categoriasToInsert.filter(c => !!c.co_categoria_problema);
  for (const c of children) {
    const exist = await prisma.tb_categoria_problema.findUnique({
      where: { co_seq_categoria_problema: c.co_seq_categoria_problema }
    });
    if (!exist) {
      try {
        await prisma.tb_categoria_problema.create({
          data: c
        });
        count++;
      } catch(e) {}
    }
  }

  console.log(`Sucesso: ${count} registros migrados! (Muitos podem já existir)`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

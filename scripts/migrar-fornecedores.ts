import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Atualizando flag st_fornecedor dos PJs no Banco de Dados...');

  const sqlPath = path.join(process.cwd(), 'suporte_real.sql');
  const fileData = fs.readFileSync(sqlPath, 'latin1');
  const lines = fileData.split('\n');

  let inPJ = false;
  let cols: string[] = [];
  const fornecedores: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.match(/^COPY\s+[A-Za-z0-9_.]*tb_pessoa_juridica\b.*\(/)) {
      inPJ = true;
      const match = line.match(/\((.*?)\)/);
      if (match) {
        cols = match[1].split(',').map(c => c.trim());
      }
      continue;
    }
    if (inPJ) {
      if (line === '\\.') {
        inPJ = false;
        continue;
      }
      const values = line.split('\t');
      
      const stFornecedorIndex = cols.indexOf('st_fornecedor');
      const idIndex = cols.indexOf('co_seq_pessoa_juridica');

      if (idIndex > -1 && stFornecedorIndex > -1) {
        const id = parseInt(values[idIndex]);
        const st = values[stFornecedorIndex];
        if (st === 'S') {
           fornecedores.push(id);
        }
      }
    }
  }

  console.log(`Encontrados ${fornecedores.length} fornecedores.`);

  const currentCount = await prisma.tb_pessoa_juridica.count({ where: { st_fornecedor: 'S' } });
  if (currentCount > 0) {
      console.log(`Já existem ${currentCount} fornecedores populados no SQLite.`);
  }

  let updatedCount = 0;
  for (const f_id of fornecedores) {
     try {
       await prisma.tb_pessoa_juridica.update({
         where: { co_seq_pessoa_juridica: f_id },
         data: { st_fornecedor: 'S' }
       });
       updatedCount++;
     } catch(e) {
       // if not exists yet because it wasn't migrated initially?
       // we might need to fully extract it!
     }
  }

  console.log(`Atualizados: ${updatedCount} fornecedores.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

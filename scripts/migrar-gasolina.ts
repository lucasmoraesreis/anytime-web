import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Migrando tb_gasolina...');

  const sqlPath = path.join(process.cwd(), 'suporte_real.sql');
  const fileData = fs.readFileSync(sqlPath, 'latin1');
  const lines = fileData.split('\n');

  let inG = false;
  let cols: string[] = [];
  const historico: any[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.match(/^COPY\s+[A-Za-z0-9_.]*tb_gasolina\b.*\(/)) {
      inG = true;
      const match = line.match(/\((.*?)\)/);
      if (match) {
        cols = match[1].split(',').map(c => c.trim());
      }
      continue;
    }
    if (inG) {
      if (line === '\\.') {
        inG = false;
        continue;
      }
      const values = line.split('\t');
      
      const idxId = cols.indexOf('co_seq_gasolina');
      const idxDt = cols.indexOf('dt_gasolina');
      const idxValor = cols.indexOf('nu_valor');

      if (idxId > -1 && idxValor > -1) {
        let dt = null;
        if (idxDt > -1 && values[idxDt] !== '\\N') {
           const parsed = new Date(values[idxDt]);
           if (!isNaN(parsed.getTime())) {
              dt = parsed;
           }
        }
        
        const valor = parseFloat(values[idxValor].replace(',', '.'));
        if (!isNaN(valor) && dt !== null) {
           historico.push({
              co_seq_gasolina: parseInt(values[idxId]),
              dt_gasolina: dt,
              nu_valor: valor
           });
        }
      }
    }
  }

  console.log(`Encontrados ${historico.length} registros de gasolina no SQL.`);

  let insertedCount = 0;
  for (const g of historico) {
     try {
       await prisma.tb_gasolina.upsert({
         where: { co_seq_gasolina: g.co_seq_gasolina },
         update: { 
            dt_gasolina: g.dt_gasolina,
            nu_valor: g.nu_valor
         },
         create: {
            co_seq_gasolina: g.co_seq_gasolina,
            dt_gasolina: g.dt_gasolina,
            nu_valor: g.nu_valor
         }
       });
       insertedCount++;
     } catch(e) {
       console.error(e);
     }
  }

  console.log(`Migrados/Atualizados: ${insertedCount} históricos.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

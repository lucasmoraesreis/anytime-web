import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Migrando tb_veiculo...');

  const sqlPath = path.join(process.cwd(), 'suporte_real.sql');
  const fileData = fs.readFileSync(sqlPath, 'latin1');
  const lines = fileData.split('\n');

  let inV = false;
  let cols: string[] = [];
  const veiculos: any[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.match(/^COPY\s+[A-Za-z0-9_.]*tb_veiculo\b.*\(/)) {
      inV = true;
      const match = line.match(/\((.*?)\)/);
      if (match) {
        cols = match[1].split(',').map(c => c.trim());
      }
      continue;
    }
    if (inV) {
      if (line === '\\.') {
        inV = false;
        continue;
      }
      const values = line.split('\t');
      
      const idxId = cols.indexOf('co_seq_veiculo');
      const idxMarca = cols.indexOf('ds_marca');
      const idxModelo = cols.indexOf('ds_modelo');
      const idxConsumo = cols.indexOf('nu_consumo');

      if (idxId > -1 && idxModelo > -1) {
        veiculos.push({
           co_seq_veiculo: parseInt(values[idxId]),
           ds_marca: idxMarca > -1 ? (values[idxMarca] === '\\N' ? null : values[idxMarca]) : null,
           ds_modelo: values[idxModelo] === '\\N' ? 'Desconhecido' : values[idxModelo],
           nu_consumo: idxConsumo > -1 ? (values[idxConsumo] === '\\N' ? null : parseFloat(values[idxConsumo].replace(',','.'))) : null
        });
      }
    }
  }

  console.log(`Encontrados ${veiculos.length} veículos no SQL.`);

  let insertedCount = 0;
  for (const v of veiculos) {
     try {
       await prisma.tb_veiculo.upsert({
         where: { co_seq_veiculo: v.co_seq_veiculo },
         update: { 
            ds_marca: v.ds_marca,
            ds_modelo: v.ds_modelo,
            nu_consumo: v.nu_consumo
         },
         create: {
            co_seq_veiculo: v.co_seq_veiculo,
            ds_marca: v.ds_marca,
            ds_modelo: v.ds_modelo,
            nu_consumo: v.nu_consumo
         }
       });
       insertedCount++;
     } catch(e) {
       console.error(e);
     }
  }

  console.log(`Migrados/Atualizados: ${insertedCount} veículos.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

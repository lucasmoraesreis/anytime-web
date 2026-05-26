import * as fs from 'fs';
import * as path from 'path';
import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Extraindo Ordens de Serviço do SQL de Backup...');
  
  const sqlPath = path.join(process.cwd(), 'suporte_real.sql');
  if (!fs.existsSync(sqlPath)) {
    console.log('Arquivo suporte_real.sql não encontrado.');
    return;
  }

  // Known Servico Types from previous seed
  const knownTypes = new Set([12, 3, 18, 4, 17, 5, 11, 16, 21, 7, 8, 9, 19, 15, 13, 10, 14, 6, 1]);

  const fileData = fs.readFileSync(sqlPath, 'latin1');
  const lines = fileData.split('\n');

  let inOsTable = false;
  let cols: string[] = [];
  let osToInsert = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line.startsWith('COPY tb_ordem_servico (')) {
      inOsTable = true;
      // parse columns
      const match = line.match(/\((.*?)\)/);
      if (match) {
        cols = match[1].split(',').map(c => c.trim());
      }
      continue;
    }

    if (inOsTable) {
      if (line === '\\.') {
        break; // end of copy data
      }
      
      const values = line.split('\t');
      const record: any = {};
      
      cols.forEach((col, idx) => {
        let val = values[idx];
        if (val === '\\N' || val === undefined) {
          record[col] = null;
        } else {
          record[col] = val;
        }
      });

      const tipoServicoId = parseInt(record['co_tipo_servico']);
      
      // se pertencer a esse grupo
      if (!isNaN(tipoServicoId) && knownTypes.has(tipoServicoId)) {
        osToInsert.push({
          co_seq_ordem_servico: parseInt(record['co_seq_ordem_servico']),
          ds_problema: record['ds_problema'] ? record['ds_problema'].substring(0, 100) : null,
          co_tipo_servico: tipoServicoId,
          status: record['st_resolvido'] === 'S' ? 'FINALIZADO' : 'ABERTO',
          nu_chamado: record['nu_chamado'] || null,
        });
      }
    }
  }

  console.log(`Encontradas ${osToInsert.length} Ordens de Serviço legadas vinculadas!`);
  
  // Disable FK check locally if possible, but SQLite handles it per connection.
  // Instead, we just upsert cleanly with only the minimal needed relations.
  console.log('Iniciando importação no banco SQLite (apenas ids e chaves básicas)...');
  
  let successCount = 0;

  for (const os of osToInsert) {
    try {
      await prisma.tb_ordem_servico.upsert({
        where: { co_seq_ordem_servico: os.co_seq_ordem_servico },
        update: { 
          co_tipo_servico: os.co_tipo_servico 
        },
        create: {
          co_seq_ordem_servico: os.co_seq_ordem_servico,
          co_tipo_servico: os.co_tipo_servico,
          ds_problema: os.ds_problema || "Importado do Legado",
          nu_chamado: os.nu_chamado
        }
      });
      successCount++;
    } catch (e: any) {
      // Ignora erros de integridade (clientes faltantes, etc.)
    }
  }

  console.log(`Sucesso: ${successCount} OS importadas/atualizadas com sucesso!`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, collection, doc, writeBatch } from 'firebase/firestore';
import fs from 'fs';
import readline from 'readline';
import path from 'path';

/**
 * @fileOverview MOTOR DE MIGRAÇÃO ELITE 2026 - V.SAFE
 * Otimizado para prototipagem sob restrição de cota (Quota Aware).
 */

const firebaseConfig = {
  "projectId": "studio-9812352489-912e6",
  "appId": "1:874769955143:web:014e2cc0d9be27e208b462",
  "apiKey": "AIzaSyBRzL3fu6yTBt1UzCjxDVbEeCbuMf-efgU",
  "authDomain": "studio-9812352489-912e6.firebaseapp.com",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const MAX_RECORDS_PER_TABLE = 100; // Reduzido para garantir que o básico entre mesmo com cota baixa

async function findSqlFile(searchDirs: string[]): Promise<string | null> {
  for (const dir of searchDirs) {
    const fullPath = path.isAbsolute(dir) ? dir : path.join(process.cwd(), dir);
    if (!fs.existsSync(fullPath)) continue;
    try {
      const files = fs.readdirSync(fullPath);
      const sqlFile = files.find(f => f.toLowerCase().endsWith('.sql'));
      if (sqlFile) return path.join(fullPath, sqlFile);
    } catch (e) {
      continue;
    }
  }
  return null;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function runMigration() {
  console.log('\n🚀 [ANYTIME ELITE 2026] MOTOR DE MIGRAÇÃO CONSCIENTE DE COTA');
  console.log('==========================================================');
  
  try {
    await signInAnonymously(auth);
    console.log('[AUTH] Sucesso!\n');

    const searchPaths = [process.cwd(), 'banco', 'sql', 'database'];
    const filePath = await findSqlFile(searchPaths);

    if (!filePath) {
      console.error(`[ERRO] Arquivo .sql não encontrado.`);
      process.exit(1);
    }

    console.log(`[LOG] Arquivo: ${filePath}`);
    const fileStream = fs.createReadStream(filePath);
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

    let currentTable = '';
    let isCopying = false;
    let batch = writeBatch(db);
    let batchCount = 0;
    let totalCount = 0;
    let tableRecordCount = 0;

    for await (const line of rl) {
      const trimmedLine = line.trim();

      if (trimmedLine.startsWith('COPY ')) {
        const match = trimmedLine.match(/COPY\s+([\w\.]+)\s+\((.*?)\)/i);
        if (match) {
          currentTable = match[1].replace('dbmanatus.', '').replace('public.', '');
          isCopying = true;
          tableRecordCount = 0;
          console.log(`\n[TABELA] Sincronizando: ${currentTable}`);
          continue;
        }
      }

      if (trimmedLine === '\\.') {
        isCopying = false;
        if (batchCount > 0) {
          try {
            await batch.commit();
            batch = writeBatch(db);
            batchCount = 0;
          } catch (e: any) {
            if (e.message?.includes('RESOURCE_EXHAUSTED')) {
              console.log('\n⚠️ [COTA ESGOTADA] O limite diário do Google Cloud foi atingido.');
              console.log('>>> O que foi processado até aqui já está disponível no site.');
              console.log('>>> O site usará dados de demonstração para os itens restantes.');
              process.exit(0);
            }
          }
        }
        continue;
      }

      if (isCopying && trimmedLine !== '' && tableRecordCount < MAX_RECORDS_PER_TABLE) {
        const values = line.split('\t').map(v => v.trim() === '\\N' ? null : v.trim());
        let ref;
        let data: any = { migratedAt: new Date().toISOString() };

        if (currentTable === 'tb_pessoa_juridica') {
            ref = doc(collection(db, 'clients'), `PJ_${values[0]}`);
            data = { ...data, co_seq_pessoa_juridica: parseInt(values[0]!), no_razao_social: values[1], nu_cnpj: values[2], type: 'PJ', name: values[1] };
        } else if (currentTable === 'tb_ordem_servico') {
            ref = doc(collection(db, 'serviceOrders'), `OS_${values[0]}`);
            data = { ...data, co_seq_ordem_servico: parseInt(values[0]!), dt_inicio: values[1], ds_problema: values[6], status: values[8] === 'S' ? 'CONCLUÍDA' : 'ABERTA', nu_chamado: values[10], clientName: 'Cliente Migrado' };
        }

        if (ref) {
          batch.set(ref, data, { merge: true });
          batchCount++;
          totalCount++;
          tableRecordCount++;

          if (batchCount >= 400) {
            try {
                await batch.commit();
                batch = writeBatch(db);
                batchCount = 0;
                await sleep(1000);
            } catch (e: any) {
                if (e.message?.includes('RESOURCE_EXHAUSTED')) process.exit(0);
            }
          }
        }
      }
    }

    console.log(`\n✅ [FINALIZADO] Carga de amostra concluída.`);
    process.exit(0);

  } catch (error) {
    process.exit(1);
  }
}

runMigration();
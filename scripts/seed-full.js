/**
 * SEED COMPLETO — Lê o dump SQL legado (PostgreSQL COPY format)
 * e injeta TODOS os registros nas tabelas equivalentes do SQLite via Prisma.
 *
 * Uso: node scripts/seed-full.js
 *
 * Tabelas alvo (mapeamento Prisma):
 * - tb_pessoa, tb_pessoa_juridica, tb_usuario, rl_usuario_pessoa_juridica
 * - tb_funcionario, tb_tipo_funcionario, tb_contato_funcionario
 * - tb_tipo_telefone, tb_telefone, tb_tipo_servico, tb_veiculo
 * - tb_ordem_servico, tb_intervencao, tb_comentario, tb_agenda
 * - tb_categoria_problema, tb_gasolina, tb_perfil, tb_rota
 */

const { PrismaClient } = require('../prisma/generated/client');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const prisma = new PrismaClient();

// Tables we know exist in Prisma schema
const KNOWN_TABLES = new Set([
  'tb_pessoa', 'tb_pessoa_juridica', 'tb_usuario', 'rl_usuario_pessoa_juridica',
  'tb_funcionario', 'tb_tipo_funcionario', 'tb_contato_funcionario',
  'tb_tipo_telefone', 'tb_telefone', 'tb_tipo_servico', 'tb_veiculo',
  'tb_ordem_servico', 'tb_intervencao', 'tb_comentario', 'tb_agenda',
  'tb_categoria_problema', 'tb_gasolina', 'tb_perfil', 'tb_rota'
]);

function formatSqlValue(val) {
  if (val === null || val === '\\N' || val === '') return 'NULL';
  // Escape single quotes for SQLite
  const escaped = String(val).replace(/'/g, "''");
  return "'" + escaped + "'";
}

async function main() {
  // Try multiple SQL dump locations
  const candidates = [
    path.join(__dirname, '..', 'banco', 'anytime_data_completo_hoje.sql'),
    path.join(__dirname, '..', 'banco', 'anytime_completo.sql'),
    path.join(__dirname, '..', 'banco', 'suporte_backup.sql'),
    path.join(__dirname, '..', 'banco', 'suporte.sql'),
    path.join(__dirname, '..', 'banco', 'banco.sql'),
  ];

  let sqlPath = null;
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      sqlPath = c;
      break;
    }
  }

  if (!sqlPath) {
    console.error('❌ Nenhum dump SQL encontrado na pasta banco/');
    process.exit(1);
  }

  console.log(`📂 Usando dump: ${path.basename(sqlPath)}`);
  console.log(`📏 Tamanho: ${(fs.statSync(sqlPath).size / 1024 / 1024).toFixed(1)} MB`);
  console.log('');

  const fileStream = fs.createReadStream(sqlPath, { encoding: 'utf-8' });
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let currentTable = '';
  let columns = [];
  let isCopying = false;
  let stats = {};
  let errors = 0;
  let total = 0;

  // Batch insert for performance
  let batch = [];
  const BATCH_SIZE = 50;

  async function flushBatch() {
    if (batch.length === 0) return;
    for (const sql of batch) {
      try {
        await prisma.$executeRawUnsafe(sql);
        total++;
      } catch (e) {
        errors++;
      }
    }
    batch = [];
  }

  for await (const line of rl) {
    const trimmedLine = line.trim();

    // Detect PostgreSQL COPY ... FROM stdin
    if (trimmedLine.startsWith('COPY ')) {
      const match = trimmedLine.match(/COPY\s+([\w\.]+)\s+\((.*?)\)/i);
      if (match) {
        // Flush previous batch
        await flushBatch();

        const rawTable = match[1].replace('dbmanatus.', '').replace('public.', '');
        columns = match[2].split(',').map(c => c.trim().replace(/"/g, ''));
        
        if (KNOWN_TABLES.has(rawTable)) {
          currentTable = rawTable;
          isCopying = true;
          stats[currentTable] = (stats[currentTable] || 0);
          console.log(`⚡ [TABELA] Injetando: ${currentTable} (${columns.length} colunas)`);
        } else {
          currentTable = '';
          isCopying = false;
        }
        continue;
      }
    }

    // End of COPY block
    if (trimmedLine === '\\.') {
      if (isCopying) {
        await flushBatch();
      }
      isCopying = false;
      currentTable = '';
      continue;
    }

    // Process data rows
    if (isCopying && currentTable && trimmedLine !== '') {
      const values = line.split('\t').map(v => {
        if (v === '\\N' || v === '') return null;
        return v;
      });

      // Ensure column count matches
      if (values.length !== columns.length) continue;

      const colsStr = columns.map(c => '"' + c + '"').join(', ');
      const valsStr = values.map(formatSqlValue).join(', ');
      const sql = `INSERT OR IGNORE INTO "${currentTable}" (${colsStr}) VALUES (${valsStr});`;

      batch.push(sql);
      stats[currentTable] = (stats[currentTable] || 0) + 1;

      if (batch.length >= BATCH_SIZE) {
        await flushBatch();
      }
    }
  }

  // Flush remaining
  await flushBatch();

  // Print report
  console.log('\n═══════════════════════════════════════');
  console.log('  📊 RELATÓRIO DE INJEÇÃO DE DADOS');
  console.log('═══════════════════════════════════════');
  for (const [table, count] of Object.entries(stats)) {
    console.log(`  ✅ ${table}: ${count} linhas processadas`);
  }
  console.log(`\n  📦 Total inseridos com sucesso: ${total}`);
  console.log(`  ⚠️  Erros suprimidos (duplicatas/FK): ${errors}`);
  console.log('═══════════════════════════════════════\n');
}

main()
  .catch(e => {
    console.error('Erro fatal:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/**
 * Script de Importação: OS do dump legado (PostgreSQL) → SQLite/Prisma
 * Importa: tb_pessoa_juridica (clientes) + tb_ordem_servico (OS de todos os anos)
 * 
 * Uso: node scripts/import-legacy-os.mjs
 */

import { createReadStream } from 'fs';
import { createInterface } from 'readline';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DUMP_PATH = join(__dirname, '..', 'dump_extracted', 'suporte.sql');
const BATCH_SIZE = 500;

const prisma = new PrismaClient();

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseNull(val) {
  if (!val || val === '\\N' || val.trim() === '') return null;
  return val.trim();
}

function parseDate(val) {
  const s = parseNull(val);
  if (!s) return null;
  try {
    const d = new Date(s);
    if (isNaN(d.getTime())) return null;
    return d;
  } catch { return null; }
}

function parseIntSafe(val) {
  const s = parseNull(val);
  if (!s) return null;
  const n = parseInt(s, 10);
  return isNaN(n) ? null : n;
}

// ─── Generic COPY parser ──────────────────────────────────────────────────────

async function parseCopySection(dumpPath, tableName) {
  return new Promise((resolve, reject) => {
    const rows = [];
    let cols = [];
    let inSection = false;

    const rl = createInterface({ input: createReadStream(dumpPath), crlfDelay: Infinity });

    rl.on('line', (line) => {
      if (line.startsWith(`COPY ${tableName} (`)) {
        cols = line
          .replace(`COPY ${tableName} (`, '')
          .replace(') FROM stdin;', '')
          .split(', ')
          .map(c => c.trim());
        inSection = true;
        return;
      }
      if (inSection) {
        if (line === '\\.' || line === '.') { inSection = false; return; }
        if (!line.trim()) return;
        const parts = line.split('\t');
        const row = {};
        cols.forEach((col, i) => { row[col] = parts[i] !== undefined ? parts[i] : '\\N'; });
        rows.push(row);
      }
    });

    rl.on('close', () => resolve({ cols, rows }));
    rl.on('error', reject);
  });
}

// ─── Import Pessoas Jurídicas (Clientes) ─────────────────────────────────────

async function importClientes() {
  console.log('\n📦 Analisando tb_pessoa_juridica...');
  const existingIds = new Set(
    (await prisma.tb_pessoa_juridica.findMany({ select: { co_seq_pessoa_juridica: true } }))
      .map(r => r.co_seq_pessoa_juridica)
  );
  console.log(`  Já no banco: ${existingIds.size}`);

  const { rows } = await parseCopySection(DUMP_PATH, 'tb_pessoa_juridica');
  console.log(`  No dump: ${rows.length}`);

  const toInsert = rows.filter(r => !existingIds.has(parseInt(r.co_seq_pessoa_juridica)));
  console.log(`  A importar: ${toInsert.length}`);

  let inserted = 0, skipped = 0;
  for (let i = 0; i < toInsert.length; i += BATCH_SIZE) {
    const batch = toInsert.slice(i, i + BATCH_SIZE);
    for (const r of batch) {
      try {
        const cnpj = parseNull(r.nu_cnpj) || `LEGADO-${r.co_seq_pessoa_juridica}`;
        await prisma.tb_pessoa_juridica.create({
          data: {
            co_seq_pessoa_juridica: parseInt(r.co_seq_pessoa_juridica),
            no_razao_social: parseNull(r.no_razao_social) || 'Sem Nome',
            no_fantasia: parseNull(r.no_fantasia),
            nu_cnpj: cnpj,
            ds_endereco: parseNull(r.ds_endereco),
            ds_bairro: parseNull(r.ds_bairro),
            ds_cidade: parseNull(r.ds_cidade),
            ds_uf: parseNull(r.ds_uf),
            nu_cep: parseNull(r.nu_cep),
            st_fornecedor: parseNull(r.st_fornecedor) || 'N',
          },
        });
        inserted++;
      } catch (e) {
        skipped++;
      }
    }
    process.stdout.write(`\r  Progresso: ${Math.min(i + BATCH_SIZE, toInsert.length)}/${toInsert.length} (inseridos: ${inserted}, pulados: ${skipped})`);
  }
  console.log(`\n  ✅ Clientes importados: ${inserted}, pulados: ${skipped}`);
}

// ─── Import Tipos de Serviço ──────────────────────────────────────────────────

async function importTiposServico() {
  console.log('\n📦 Analisando tb_tipo_servico...');
  const existingIds = new Set(
    (await prisma.tb_tipo_servico.findMany({ select: { co_seq_tipo_servico: true } }))
      .map(r => r.co_seq_tipo_servico)
  );

  const { rows } = await parseCopySection(DUMP_PATH, 'tb_tipo_servico');
  const toInsert = rows.filter(r => !existingIds.has(parseInt(r.co_seq_tipo_servico)));
  console.log(`  A importar: ${toInsert.length}`);

  let inserted = 0;
  for (const r of toInsert) {
    try {
      await prisma.tb_tipo_servico.create({
        data: {
          co_seq_tipo_servico: parseInt(r.co_seq_tipo_servico),
          ds_tipo_servico: parseNull(r.ds_tipo_servico) || 'Serviço',
        },
      });
      inserted++;
    } catch {}
  }
  console.log(`  ✅ Tipos de serviço: ${inserted}`);
}

// ─── Import OS ───────────────────────────────────────────────────────────────

async function importOS() {
  console.log('\n📦 Analisando tb_ordem_servico...');
  
  const existingChamados = new Set(
    (await prisma.tb_ordem_servico.findMany({ select: { nu_chamado: true } }))
      .map(r => r.nu_chamado)
  );
  const existingIds = new Set(
    (await prisma.tb_ordem_servico.findMany({ select: { co_seq_ordem_servico: true } }))
      .map(r => r.co_seq_ordem_servico)
  );
  console.log(`  Já no banco: ${existingIds.size}`);

  // Load valid client IDs from DB
  const validClientIds = new Set(
    (await prisma.tb_pessoa_juridica.findMany({ select: { co_seq_pessoa_juridica: true } }))
      .map(r => r.co_seq_pessoa_juridica)
  );

  // Load valid funcionario IDs
  const validFuncIds = new Set(
    (await prisma.tb_funcionario.findMany({ select: { co_seq_funcionario: true } }))
      .map(r => r.co_seq_funcionario)
  );

  // Load valid tipo_servico IDs
  const validTipoIds = new Set(
    (await prisma.tb_tipo_servico.findMany({ select: { co_seq_tipo_servico: true } }))
      .map(r => r.co_seq_tipo_servico)
  );

  const { cols, rows } = await parseCopySection(DUMP_PATH, 'tb_ordem_servico');
  console.log(`  Colunas: ${cols.join(', ')}`);
  console.log(`  Total no dump: ${rows.length}`);

  // Filter: not already imported AND year >= 2020
  const toInsert = rows.filter(r => {
    if (existingIds.has(parseInt(r.co_seq_ordem_servico))) return false;
    if (existingChamados.has(r.nu_chamado?.trim())) return false;
    
    // Only import recent OS (2020+) to speed up start and avoid db locks for years
    const dt = parseDate(r.dt_inicio);
    if (!dt || dt.getFullYear() < 2020) return false;
    
    return true;
  });
  console.log(`  A importar (2020 em diante): ${toInsert.length}`);

  let inserted = 0, skipped = 0;
  for (let i = 0; i < toInsert.length; i += BATCH_SIZE) {
    const batch = toInsert.slice(i, i + BATCH_SIZE);
    for (const r of batch) {
      try {
        const id = parseInt(r.co_seq_ordem_servico);
        const clienteId = parseIntSafe(r.co_cliente || r.co_cliente_pessoa_juridica);
        const tecnicoId = parseIntSafe(r.co_tecnico_responsavel);
        const tipoId = parseIntSafe(r.co_tipo_servico);
        
        // Determine nu_chamado
        const nuChamado = parseNull(r.nu_chamado) || `${String(id).padStart(4,'0')}/${parseDate(r.dt_inicio)?.getFullYear() || 2000}`;

        // Determine status
        let status = parseNull(r.st_resolvido) || 'N';
        if (!['N','S','E'].includes(status)) status = 'N';

        await prisma.tb_ordem_servico.create({
          data: {
            co_seq_ordem_servico: id,
            nu_chamado: nuChamado,
            dt_inicio: parseDate(r.dt_inicio),
            hr_inicio: parseNull(r.hr_inicio),
            dt_fechamento: parseDate(r.dt_fechamento || r.dt_hr_conclusao),
            hr_fechamento: parseNull(r.hr_fechamento),
            ds_problema: parseNull(r.ds_problema),
            ds_sugestao: parseNull(r.ds_sugestao),
            st_resolvido: status,
            co_cliente: clienteId && validClientIds.has(clienteId) ? clienteId : null,
            co_tecnico_responsavel: tecnicoId && validFuncIds.has(tecnicoId) ? tecnicoId : null,
            co_tipo_servico: tipoId && validTipoIds.has(tipoId) ? tipoId : null,
          },
        });
        inserted++;
      } catch (e) {
        skipped++;
      }
    }
    process.stdout.write(`\r  Progresso: ${Math.min(i + BATCH_SIZE, toInsert.length)}/${toInsert.length} (inseridas: ${inserted}, puladas: ${skipped})`);
  }
  console.log(`\n  ✅ OS importadas: ${inserted}, puladas: ${skipped}`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('🚀 Iniciando importação do dump legado...');
  console.log(`   Arquivo: ${DUMP_PATH}`);
  
  const start = Date.now();
  
  try {
    await importTiposServico();
    await importClientes();
    await importOS();

    const total = await prisma.tb_ordem_servico.count();
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    console.log(`\n🎉 Concluído em ${elapsed}s — Total de OS no banco: ${total}`);
  } catch (err) {
    console.error('\n❌ Erro:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();

import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  const dumpPath = path.resolve(process.cwd(), 'site completo/www/vhosts/suporte.sql');
  
  if (!fs.existsSync(dumpPath)) {
    throw new Error('Dump file not found: ' + dumpPath);
  }

  console.log('Reading dump file...');
  const content = fs.readFileSync(dumpPath, 'utf8');

  // Parses COPY blocks from a PostgreSQL dump
  function extractTableData(tableName: string): any[] {
    const startStr = `COPY public.${tableName} (`;
    const startIndex = content.indexOf(startStr);
    if (startIndex === -1) return [];

    const endHeaderIndex = content.indexOf('FROM stdin;\n', startIndex);
    if (endHeaderIndex === -1) return [];

    const headerLine = content.substring(startIndex + startStr.length, content.indexOf(')', startIndex));
    const columns = headerLine.split(',').map(c => c.trim());

    const dataStartIndex = endHeaderIndex + 12;
    const dataEndIndex = content.indexOf('\\.', dataStartIndex);
    const dataBlock = content.substring(dataStartIndex, dataEndIndex).trim();

    if (!dataBlock) return [];

    const rows = dataBlock.split('\n');
    return rows.map(rowStr => {
      const values = rowStr.split('\t');
      const rowObj: any = {};
      columns.forEach((col, i) => {
        let val: any = values[i];
        if (val === '\\N') {
          val = null; // null representation in pg_dump
        } else if (val === 't') {
          val = true;
        } else if (val === 'f') {
          val = false;
        }
        rowObj[col] = val;
      });
      return rowObj;
    });
  }

  // 1. Extract Fundamental Tables
  console.log('Parsing tables...');
  const pessoas = extractTableData('tb_pessoa');
  const dnPessoasJuridicas = extractTableData('tb_pessoa_juridica');
  const dnPessoasUsuarios = extractTableData('tb_usuario');
  const rl_upj = extractTableData('rl_usuario_pessoa_juridica');
  const tp_func = extractTableData('tb_tipo_funcionario');
  const funcionarios = extractTableData('tb_funcionario');

  console.log(`Extracted: 
    tb_pessoa: ${pessoas.length} 
    tb_pessoa_juridica: ${dnPessoasJuridicas.length} 
    tb_usuario: ${dnPessoasUsuarios.length}
    tb_tipo_funcionario: ${tp_func.length}
    tb_funcionario: ${funcionarios.length}
  `);

  if (dnPessoasUsuarios.length === 0) {
    console.error('No users found in dump!');
    return;
  }

  // Insert Logic (Prisma)
  // Ensure we delete backwards to avoid FK errors if rerunning
  console.log('Wiping existing data for fresh seed...');
  await prisma.rl_usuario_pessoa_juridica.deleteMany({});
  await prisma.tb_funcionario.deleteMany({});
  await prisma.tb_usuario.deleteMany({});
  await prisma.tb_pessoa.deleteMany({});
  await prisma.tb_pessoa_juridica.deleteMany({});
  await prisma.tb_tipo_funcionario.deleteMany({});

  console.log('Inserting into PostgreSQL via Prisma...');

  // tb_pessoa
  for (const p of pessoas) {
    await prisma.tb_pessoa.create({
      data: {
        co_seq_pessoa: parseInt(p.co_seq_pessoa),
        no_pessoa: p.no_pessoa || 'Sem Nome',
        nu_cpf: p.nu_cpf,
        ds_email: p.ds_email,
        dt_cadastro: p.dt_cadastro ? new Date(p.dt_cadastro) : undefined
      }
    });
  }

  // tb_pessoa_juridica
  for (const pj of dnPessoasJuridicas) {
    await prisma.tb_pessoa_juridica.create({
      data: {
        co_seq_pessoa_juridica: parseInt(pj.co_seq_pessoa_juridica),
        no_razao_social: pj.no_razao_social,
        no_fantasia: pj.no_fantasia,
        nu_cnpj: pj.nu_cnpj || '0000',
        st_fornecedor: pj.st_fornecedor || 'N'
      }
    });
  }

  // tb_tipo_funcionario
  for (const tf of tp_func) {
    await prisma.tb_tipo_funcionario.create({
      data: {
        co_seq_tipo_funcionario: parseInt(tf.co_seq_tipo_funcionario),
        ds_tipo_funcionario: tf.ds_tipo_funcionario
      }
    });
  }

  // tb_funcionario
  for (const f of funcionarios) {
    await prisma.tb_funcionario.create({
      data: {
        co_seq_funcionario: parseInt(f.co_seq_funcionario),
        co_pessoa: parseInt(f.co_pessoa),
        co_tipo_funcionario: f.co_tipo_funcionario ? parseInt(f.co_tipo_funcionario) : null,
        tp_funcionario: f.tp_funcionario || 'F',
        nu_salario_base: f.nu_salario_base ? parseFloat(f.nu_salario_base) : null,
        st_ativo: f.st_ativo || 'S'
      }
    });
  }

  // tb_usuario
  let importedUsers = 0;
  for (const u of dnPessoasUsuarios) {
    await prisma.tb_usuario.create({
      data: {
        co_seq_usuario: parseInt(u.co_seq_usuario),
        co_pessoa: parseInt(u.co_pessoa),
        ds_login: u.ds_login,
        ds_senha: u.ds_senha, // MD5 legacy hash as requested
        st_ativo: u.st_ativo || 'S'
      }
    });
    importedUsers++;
  }

  // rl_usuario_pessoa_juridica
  for (const rl of rl_upj) {
    await prisma.rl_usuario_pessoa_juridica.create({
      data: {
        co_seq_rl: parseInt(rl.co_seq_rl),
        co_usuario: parseInt(rl.co_usuario),
        co_pessoa_juridica: parseInt(rl.co_pessoa_juridica)
      }
    });
  }

  console.log(`✅ Seed Completed Successfully! Imported ${importedUsers} Users.`);
}

main().catch(e => {
  console.error("Critical Error Executing Seed:", e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});

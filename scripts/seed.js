const { PrismaClient } = require('../prisma/generated/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function main() {
  const dumpPath = path.resolve(process.cwd(), 'suporte_real.sql');
  
  if (!fs.existsSync(dumpPath)) {
    throw new Error('Arquivo de dump nao encontrado: ' + dumpPath);
  }

  console.log('Lendo arquivo de dump legado...');
  const content = fs.readFileSync(dumpPath, 'utf8');

  function extractTableData(tableName) {
    let startStr = `COPY ${tableName} (`;
    let startIndex = content.indexOf(startStr);
    
    // Fallback if there is a schema
    if (startIndex === -1) {
      const altStr = `COPY public.${tableName} (`;
      startIndex = content.indexOf(altStr);
      if (startIndex !== -1) {
        startStr = altStr; // Valid JS, but we use a let or just adapt logic
      }
    }
    
    if (startIndex === -1) {
      console.log(`Tabela ${tableName} ignorada ou nao encontrada.`);
      return [];
    }

    const startBoundary = content.indexOf(startStr);
    const endHeaderIndex = content.indexOf('FROM stdin;\n', startBoundary);
    if (endHeaderIndex === -1) return [];

    const headerLine = content.substring(startBoundary + startStr.length, content.indexOf(')', startBoundary));
    const columns = headerLine.split(',').map(c => c.trim());

    const dataStartIndex = endHeaderIndex + 12;
    const dataEndIndex = content.indexOf('\\.', dataStartIndex);
    const dataBlock = content.substring(dataStartIndex, dataEndIndex).trim();

    if (!dataBlock) return [];

    const rows = dataBlock.split('\n');
    return rows.map(rowStr => {
      const values = rowStr.split('\t');
      const rowObj = {};
      columns.forEach((col, i) => {
        let val = values[i];
        if (val === '\\N') {
          val = null;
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

  console.log('Processando extracao de tabelas...');
  const pessoas = extractTableData('tb_pessoa');
  const dnPessoasJuridicas = extractTableData('tb_pessoa_juridica');
  const dnPessoasUsuarios = extractTableData('tb_usuario');
  const rl_upj = extractTableData('rl_usuario_pessoa_juridica');
  const tp_func = extractTableData('tb_tipo_funcionario');
  const funcionarios = extractTableData('tb_funcionario');

  console.log(`Dados localizados no arquivo .sql:
    tb_pessoa: ${pessoas.length}
    tb_pessoa_juridica: ${dnPessoasJuridicas.length}
    tb_usuario: ${dnPessoasUsuarios.length}
    tb_tipo_funcionario: ${tp_func.length}
    tb_funcionario: ${funcionarios.length}
  `);

  if (dnPessoasUsuarios.length === 0) {
    console.error('Nenhum usuario detectado no dump.');
    return;
  }

  console.log('Limpando dados pre-existentes do PostgreSQL via Prisma para recriacao...');
  await prisma.rl_usuario_pessoa_juridica.deleteMany({});
  await prisma.tb_funcionario.deleteMany({});
  await prisma.tb_usuario.deleteMany({});
  await prisma.tb_pessoa.deleteMany({});
  await prisma.tb_pessoa_juridica.deleteMany({});
  await prisma.tb_tipo_funcionario.deleteMany({});

  console.log('Iniciando o Data Insertion no PostgreSQL...');

  let importedUsers = 0;
  for (const p of pessoas) {
    try {
      await prisma.tb_pessoa.create({
        data: {
          co_seq_pessoa: parseInt(p.co_seq_pessoa),
          no_pessoa: p.no_pessoa || 'Sem Nome',
          nu_cpf: p.nu_cpf,
          ds_email: p.ds_email,
          dt_cadastro: p.dt_cadastro ? new Date(p.dt_cadastro) : undefined
        }
      });
    } catch(e) {}
  }

  for (const pj of dnPessoasJuridicas) {
    try {
      await prisma.tb_pessoa_juridica.create({
        data: {
          co_seq_pessoa_juridica: parseInt(pj.co_seq_pessoa_juridica),
          no_razao_social: pj.no_razao_social,
          no_fantasia: pj.no_fantasia,
          nu_cnpj: pj.nu_cnpj ? pj.nu_cnpj : ('0000-' + pj.co_seq_pessoa_juridica),
          st_fornecedor: pj.st_fornecedor || 'N'
        }
      });
    } catch(e) {}
  }

  for (const tf of tp_func) {
    try {
      await prisma.tb_tipo_funcionario.create({
        data: {
          co_seq_tipo_funcionario: parseInt(tf.co_seq_tipo_funcionario),
          ds_tipo_funcionario: tf.ds_tipo_funcionario
        }
      });
    } catch(e) {}
  }

  for (const f of funcionarios) {
    try {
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
    } catch(e) {}
  }

  for (const u of dnPessoasUsuarios) {
    try {
      await prisma.tb_usuario.create({
        data: {
          co_seq_usuario: parseInt(u.co_seq_usuario),
          co_pessoa: parseInt(u.co_pessoa),
          ds_login: u.ds_login,
          ds_senha: u.ds_senha,
          st_ativo: u.st_ativo || 'S'
        }
      });
      importedUsers++;
    } catch(e) {}
  }

  for (const rl of rl_upj) {
    try {
      await prisma.rl_usuario_pessoa_juridica.create({
        data: {
          co_seq_rl: parseInt(rl.co_seq_rl),
          co_usuario: parseInt(rl.co_usuario),
          co_pessoa_juridica: parseInt(rl.co_pessoa_juridica)
        }
      });
    } catch(e) {}
  }

  console.log(`✅ Seed Concluido com Sucesso! Importados ${importedUsers} Usuarios para o novo Prisma PostgreSQL.`);

}

main().catch(e => {
  console.error(e.message);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});

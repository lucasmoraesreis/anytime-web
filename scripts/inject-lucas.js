const { PrismaClient } = require('../prisma/generated/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

async function main() {
  console.log("Injetando usuario master lucas.moraes para homologacao...");

  const existing = await prisma.tb_usuario.findUnique({
    where: { ds_login: 'lucas.moraes' }
  });

  if (existing) {
    console.log("Usuario lucas.moraes ja existe.");
    return;
  }

  // Criar pessoa
  const pessoa = await prisma.tb_pessoa.create({
    data: {
      no_pessoa: 'Lucas Moraes',
      ds_email: 'lucas@anytime.com'
    }
  });

  // Criar funcionario (role ADMIN)
  await prisma.tb_funcionario.create({
    data: {
      co_pessoa: pessoa.co_seq_pessoa,
      tp_funcionario: 'ADMIN',
      st_ativo: 'S'
    }
  });

  // Criar usuario com senha 123456 em MD5
  const raw_senha = '123';
  const legacyHash = crypto.createHash('md5').update(raw_senha).digest('hex');

  await prisma.tb_usuario.create({
    data: {
      co_pessoa: pessoa.co_seq_pessoa,
      ds_login: 'lucas.moraes',
      ds_senha: legacyHash,
      st_ativo: 'S'
    }
  });

  console.log("SUCESSO: Usuario mestre 'lucas.moraes' injetado! Senha obrigatoria padrao: '123'");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

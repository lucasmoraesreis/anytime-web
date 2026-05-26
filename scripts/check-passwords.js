const { PrismaClient } = require('../prisma/generated/client');
const fs = require('fs');
const p = new PrismaClient();

async function main() {
  // Find users with password 123456 (hash e10adc3949ba59abbe56e057f20f883e)
  // that also have a funcionario record (so they can log in)
  const users = await p.tb_usuario.findMany({
    where: {
      ds_senha: 'e10adc3949ba59abbe56e057f20f883e',
      st_ativo: 'S',
      pessoa: { funcionarios: { some: {} } }
    },
    include: {
      pessoa: { include: { funcionarios: true } },
      empresas: true
    },
    take: 5
  });

  let output = `Users with password "123456" that are funcionarios:\n\n`;
  for (const u of users) {
    output += `login: ${u.ds_login} | nome: ${u.pessoa.no_pessoa} | empresas: ${u.empresas.length}\n`;
  }

  // Also find lucas.moraes password by trying in the SQL dump
  fs.writeFileSync('scripts/password-check.txt', output);
  console.log('Done');
  await p.$disconnect();
}
main();

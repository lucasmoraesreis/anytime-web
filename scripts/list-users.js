const { PrismaClient } = require('../prisma/generated/client');
const fs = require('fs');
const p = new PrismaClient();

async function main() {
  const users = await p.tb_usuario.findMany({
    include: { pessoa: true },
    where: { st_ativo: 'S' },
  });
  
  let output = `Total active users: ${users.length}\n`;
  for (const u of users) {
    output += `${u.ds_login} | ${u.pessoa?.no_pessoa || '?'} | pessoaId:${u.co_pessoa}\n`;
  }
  
  fs.writeFileSync('scripts/users-output.txt', output);
  console.log('Written to scripts/users-output.txt');
  await p.$disconnect();
}
main();

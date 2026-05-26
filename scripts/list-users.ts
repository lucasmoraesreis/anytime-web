import { PrismaClient } from '@prisma/client';
const p = new PrismaClient();

async function main() {
  const users = await p.tb_usuario.findMany({
    include: { pessoa: true },
    where: { st_ativo: 'S' },
  });
  users.forEach(u =>
    console.log(`${u.ds_login} | ${u.pessoa?.no_pessoa} | pessoaId: ${u.co_pessoa} | cpf: ${u.pessoa?.nu_cpf} | email: ${u.pessoa?.ds_email}`)
  );
  await p.$disconnect();
}
main();

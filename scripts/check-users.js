const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const users = await prisma.tb_usuario.findMany({
    include: {
      pessoa: {
        include: {
          funcionarios: true
        }
      }
    }
  });

  for (const u of users) {
    console.log(`User: ${u.ds_login}`);
    if (u.pessoa && u.pessoa.funcionarios.length > 0) {
      const func = u.pessoa.funcionarios[0];
      console.log(`  Tech ID: ${func.co_seq_funcionario}`);
      const osCount = await prisma.tb_ordem_servico.count({
        where: { co_tecnico_responsavel: func.co_seq_funcionario }
      });
      console.log(`  OS vinculadas: ${osCount}`);
    } else {
      console.log(`  Nenhum tecnico vinculado.`);
    }
  }
}

check().then(() => prisma.$disconnect());

const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function check() {
  const c = await p.tb_ordem_servico.count();
  console.log('Total OS in DB:', c);

  const c2 = await p.tb_ordem_servico.findMany({
    take: 25,
    skip: 0,
    orderBy: { dt_inicio: "desc" },
    include: {
      cliente: true,
      tecnico: { include: { pessoa: true } },
      tipo: true,
      intervencoes: { include: { funcionario: { include: { pessoa: true } } } },
      comentarios: true,
    },
  });
  console.log('Returned rows:', c2.length);
}

check().then(() => p.$disconnect()).catch(e => { console.log(e); p.$disconnect(); });

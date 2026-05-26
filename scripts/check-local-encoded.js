const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function check() {
  const osList = await p.tb_ordem_servico.findMany({
    where: { ds_problema: { contains: 'Instala' } },
    take: 5
  });
  console.log("Local Database test:");
  for (const os of osList) {
    console.log(os.ds_problema);
  }
}

check().catch(console.error).finally(() => p.$disconnect());

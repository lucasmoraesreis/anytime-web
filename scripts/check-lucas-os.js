const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.tb_ordem_servico.count({where: {co_tecnico_responsavel: 115}}).then(c => {
  console.log('OS count for Lucas:', c);
  p.$disconnect();
});

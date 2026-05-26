const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.tb_usuario.findFirst({ where: { ds_login: 'lucas' }, include: { pessoa: { include: { funcionarios: true } } } }).then(async u => {
  if(u && u.pessoa && u.pessoa.funcionarios.length > 0) {
    const f = u.pessoa.funcionarios[0];
    const c = await p.tb_ordem_servico.count({where:{co_tecnico_responsavel: f.co_seq_funcionario}});
    console.log('Lucas Tech ID:', f.co_seq_funcionario, 'OS Count:', c);
  } else {
    console.log('Lucas is not a technician');
  }
  p.$disconnect();
}).catch(e => { console.log(e); p.$disconnect(); });

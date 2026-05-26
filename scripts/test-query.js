const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

(async () => {
  const v = await p.tb_veiculo.findMany();
  console.log('VEICULOS:', JSON.stringify(v, null, 2));
  
  const g = await p.tb_gasolina.findMany({ orderBy: { dt_gasolina: 'desc' }, take: 5 });
  console.log('GASOLINA:', JSON.stringify(g, null, 2));

  const func = await p.tb_funcionario.findMany({
    where: { st_veiculo_proprio: 'S' },
    include: { pessoa: true }
  });
  console.log('FUNCIONARIOS COM VEICULO:', func.map(f => 
    `${f.pessoa.no_pessoa} | ${f.ds_modelo_veiculo_proprio} | ${f.nu_consumo_veiculo_proprio} km/l`
  ));

  await p.$disconnect();
})();

const { PrismaClient } = require('../prisma/generated/client');
const p = new PrismaClient();

async function run() {
  const tables = [
    ['tb_pessoa', p.tb_pessoa],
    ['tb_pessoa_juridica', p.tb_pessoa_juridica],
    ['tb_usuario', p.tb_usuario],
    ['tb_funcionario', p.tb_funcionario],
    ['tb_ordem_servico', p.tb_ordem_servico],
    ['tb_intervencao', p.tb_intervencao],
    ['tb_tipo_servico', p.tb_tipo_servico],
    ['tb_tipo_funcionario', p.tb_tipo_funcionario],
    ['tb_tipo_telefone', p.tb_tipo_telefone],
    ['tb_telefone', p.tb_telefone],
    ['tb_veiculo', p.tb_veiculo],
    ['tb_agenda', p.tb_agenda],
    ['tb_categoria_problema', p.tb_categoria_problema],
    ['tb_gasolina', p.tb_gasolina],
    ['tb_perfil', p.tb_perfil],
    ['tb_rota', p.tb_rota],
    ['tb_comentario', p.tb_comentario],
  ];
  for (const [name, model] of tables) {
    const count = await model.count();
    console.log(name + ': ' + count);
  }
  await p.$disconnect();
}
run();

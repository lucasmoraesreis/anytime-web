const { PrismaClient } = require('../prisma/generated/client');
const prisma = new PrismaClient();

async function run() {
  try {
    let client = await prisma.tb_pessoa_juridica.findFirst();
    let tecnico = await prisma.tb_funcionario.findFirst();
    
    let tipo = await prisma.tb_tipo_servico.findFirst();
    if (!tipo) {
       tipo = await prisma.tb_tipo_servico.create({ data: { ds_tipo_servico: 'Manutenção de Computadores' } });
    }

    if (!client || !tecnico) {
       console.log('No client or tech found!');
       return;
    }

    const statuses = ['N', 'E', 'S'];
    const problems = [
      'Computador travando constantemente ao iniciar',
      'Instalação de certificado digital pendente',
      'Configuração de rede e permissões no servidor',
      'Troca de memória RAM 8GB DDR4',
      'Formatação e instalação do Windows 11 PRO'
    ];

    for (let i = 0; i < 5; i++) {
       await prisma.tb_ordem_servico.create({
          data: {
             nu_chamado: ('300' + i) + '/2025',
             dt_inicio: new Date(Date.now() - (Math.random() * 1000000000)),
             ds_problema: problems[i],
             ds_sugestao: 'Verificar manuais técnicos',
             st_resolvido: statuses[i % 3],
             co_cliente: client.co_seq_pessoa_juridica,
             co_tecnico_responsavel: tecnico.co_seq_funcionario,
             co_tipo_servico: tipo.co_seq_tipo_servico,
             dt_limite_atendimento: new Date(Date.now() + 86400000)
          }
       });
    }

    console.log('OSs seeded successfully!');
  } catch(e) { console.error(e) }
  finally { await prisma.$disconnect(); }
}

run();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const tiposServicoData = [
  { co_seq_tipo_servico: 12, ds_tipo_servico: "Atendimento Avulso" },
  { co_seq_tipo_servico: 3, ds_tipo_servico: "Atendimento Mensalista" },
  { co_seq_tipo_servico: 18, ds_tipo_servico: "Bancada" },
  { co_seq_tipo_servico: 4, ds_tipo_servico: "Coleta/Entrega" },
  { co_seq_tipo_servico: 17, ds_tipo_servico: "Compras" },
  { co_seq_tipo_servico: 5, ds_tipo_servico: "Cortesia" },
  { co_seq_tipo_servico: 11, ds_tipo_servico: "Demanda Interna Manatus" },
  { co_seq_tipo_servico: 16, ds_tipo_servico: "Desenvolvimento" },
  { co_seq_tipo_servico: 21, ds_tipo_servico: "Manutenção Predial" },
  { co_seq_tipo_servico: 7, ds_tipo_servico: "Manutenção de Estação" },
  { co_seq_tipo_servico: 8, ds_tipo_servico: "Manutenção de Estação com Translado" },
  { co_seq_tipo_servico: 9, ds_tipo_servico: "Montagem e Instalação de Estação" },
  { co_seq_tipo_servico: 19, ds_tipo_servico: "Projetos Especiais" },
  { co_seq_tipo_servico: 15, ds_tipo_servico: "Proposta Comercial" },
  { co_seq_tipo_servico: 13, ds_tipo_servico: "Retorno" },
  { co_seq_tipo_servico: 10, ds_tipo_servico: "Vendas" },
  { co_seq_tipo_servico: 14, ds_tipo_servico: "Visita Comercial" },
  { co_seq_tipo_servico: 6, ds_tipo_servico: "Visita Técnica" },
];

async function main() {
  console.log('Iniciando seed de Tipos de Serviço com IDs originais...');
  
  for (const item of tiposServicoData) {
    // Usar upsert para criar ou atualizar sem falhar em caso de PK duplicada
    await prisma.tb_tipo_servico.upsert({
      where: { co_seq_tipo_servico: item.co_seq_tipo_servico },
      update: { ds_tipo_servico: item.ds_tipo_servico },
      create: { 
        co_seq_tipo_servico: item.co_seq_tipo_servico,
        ds_tipo_servico: item.ds_tipo_servico 
      },
    });
  }
  
  console.log('Seed de Tipos de Serviço concluído!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

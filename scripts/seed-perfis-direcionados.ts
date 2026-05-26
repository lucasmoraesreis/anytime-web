import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  const perfis = [
    'Coordenador Técnico',
    'Diretor Administrativo e Financeiro',
    'Diretor Comercial',
    'Diretor Técnico',
    'Gerente Técnico',
    'Master',
    'XAdministradores',
    'XUsuário Manatus'
  ];

  let ns = 0;
  for (const name of perfis) {
    const exists = await prisma.tb_tipo_funcionario.findFirst({
      where: { ds_tipo_funcionario: name }
    });
    if (!exists) {
      await prisma.tb_tipo_funcionario.create({
        data: { ds_tipo_funcionario: name }
      });
      ns++;
    }
  }
  console.log(`Sucesso: ${ns} novos perfis inseridos.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Migrando tb_perfil para tb_tipo_funcionario...');

  const perfis = await prisma.tb_perfil.findMany();
  
  let inserted = 0;
  for (const perfil of perfis) {
    if (!perfil.ds_perfil) continue;

    // fix encoding artifacts like "Tcnico" -> "Técnico" if we can, 
    // or just pass it through. The user's screenshot shows "Tcnico".
    let name = perfil.ds_perfil;
    name = name.replace(/Tcnico/g, 'Técnico')
               .replace(/Usurio/g, 'Usuário');

    // check if it already exists
    const existing = await prisma.tb_tipo_funcionario.findFirst({
      where: { ds_tipo_funcionario: name }
    });

    if (!existing) {
      await prisma.tb_tipo_funcionario.create({
        data: { ds_tipo_funcionario: name }
      });
      inserted++;
    }
  }

  console.log(`Sucesso: ${inserted} perfis únicos foram inseridos em Tipo de Funcionário.`);
}

main().catch(console.error).finally(() => prisma.$disconnect());

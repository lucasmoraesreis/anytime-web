import { PrismaClient } from '../prisma/generated/client';

const prisma = new PrismaClient();

async function main() {
  const c = await prisma.tb_categoria_problema.count({
    where: { co_categoria_problema: { not: null } }
  });
  console.log('Count of subcategories:', c);
}

main().finally(() => prisma.$disconnect());

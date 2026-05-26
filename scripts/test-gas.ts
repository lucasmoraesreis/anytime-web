import { PrismaClient } from '../prisma/generated/client';
const prisma = new PrismaClient();
async function main() {
  const c = await prisma.tb_gasolina.count();
  console.log('Count:', c);
}
main().finally(() => prisma.$disconnect());

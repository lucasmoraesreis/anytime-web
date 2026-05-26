import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const count = await prisma.tb_gasolina.count();
  const latest = await prisma.tb_gasolina.findMany({
    take: 10,
    orderBy: { dt_gasolina: 'desc' }
  });
  console.log(`Total records: ${count}`);
  console.log('Latest 10 records:');
  console.log(JSON.stringify(latest, null, 2));
}
main().finally(() => prisma.$disconnect());

import { PrismaClient } from '../prisma/generated/client';
const prisma = new PrismaClient();
async function main() {
  try {
     const count = await prisma.$executeRawUnsafe(`DELETE FROM tb_gasolina`);
     console.log("Deleted all rows!", count);
  } catch(e) {
     console.error("Failed!", e);
  }
}
main().finally(() => prisma.$disconnect());

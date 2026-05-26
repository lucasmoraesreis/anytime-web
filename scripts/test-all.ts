import { PrismaClient } from '../prisma/generated/client';
const prisma = new PrismaClient();
async function main() {
  try {
     const data = await prisma.tb_gasolina.findMany();
     console.log("Success! Count:", data.length);
  } catch(e) {
     console.error("Failed!", e);
  }
}
main().finally(() => prisma.$disconnect());

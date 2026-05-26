import { getGasolinaHistorico } from '../src/app/actions/gasolina.actions';
async function main() {
  // requires session usually, so let's check what Prisma returns
  const { PrismaClient } = await import('../prisma/generated/client');
  const prisma = new PrismaClient();
  const data = await prisma.tb_gasolina.findMany({ take: 3 });
  const plainData = data.map((d: any) => ({
      ...d,
      nu_valor: d.nu_valor ? Number(d.nu_valor) : null
  }));
  console.log(plainData);
}
main();

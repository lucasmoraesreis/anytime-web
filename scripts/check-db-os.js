const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function check() {
  try {
    const total = await p.tb_ordem_servico.count();
    console.log("Total OS count:", total);
    
    const sample = await p.tb_ordem_servico.findMany({ 
      take: 5,
      orderBy: { dt_inicio: "desc" }
    });
    console.log("Sample OS:", sample);
    
    const resultAll = await p.tb_ordem_servico.findMany({
      where: {},
      take: 50
    });
    console.log("Query with empty where count:", resultAll.length);
  } catch (err) {
    console.log("Error during check:", err.message);
  } finally {
    await p.$disconnect();
  }
}

check();

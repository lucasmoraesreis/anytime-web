'use server'

import prisma from '@/lib/prisma'
import { ensureAdmin } from '@/lib/auth-guards';

export async function getEmployees() {
  try {
    await ensureAdmin();

    const employees = await prisma.tb_funcionario.findMany({
      include: {
        pessoa: true,
      },
      orderBy: { co_seq_funcionario: 'asc' }
    });

    return employees.map((e: any) => ({
      ...e,
      id: e.co_seq_funcionario,
      nu_salario_base: e.nu_salario_base ? Number(e.nu_salario_base) : null,
      nu_consumo_veiculo_proprio: e.nu_consumo_veiculo_proprio ? Number(e.nu_consumo_veiculo_proprio) : null,
    }));
  } catch (err) {
    console.error("Erro ao buscar funcionários:", err);
    return [];
  }
}

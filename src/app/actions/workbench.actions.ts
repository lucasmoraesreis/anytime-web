'use server';

import prisma from '@/lib/prisma';
import { ensureAuthenticated } from '@/lib/auth-guards';
import { serializePrisma } from '@/lib/serialize';
import { revalidatePath } from 'next/cache';

export async function getWorkbenchMachines() {
  try {
    await ensureAuthenticated();
    const machines = await prisma.tb_maquina_bancada.findMany({
      include: {
        cliente: true,
        responsavel: { include: { pessoa: true } }
      },
      orderBy: { dt_entrada: 'desc' }
    });
    return { success: true, machines: serializePrisma(machines) };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function upsertWorkbenchMachine(data: any) {
  try {
    await ensureAuthenticated();
    const { co_seq_maquina, co_cliente, ds_equipamento, ds_problema, st_status, co_responsavel } = data;

    const payload = {
      co_cliente: co_cliente ? parseInt(co_cliente) : null,
      ds_equipamento,
      ds_problema,
      st_status: st_status || 'Aguardando',
      co_responsavel: co_responsavel ? parseInt(co_responsavel) : null,
    };

    if (co_seq_maquina) {
      await prisma.tb_maquina_bancada.update({
        where: { co_seq_maquina: parseInt(co_seq_maquina) },
        data: payload
      });
    } else {
      await prisma.tb_maquina_bancada.create({
        data: payload
      });
    }

    revalidatePath('/maquina-bancada');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteWorkbenchMachine(id: number) {
  try {
    await ensureAuthenticated();
    await prisma.tb_maquina_bancada.delete({
      where: { co_seq_maquina: id }
    });
    revalidatePath('/maquina-bancada');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

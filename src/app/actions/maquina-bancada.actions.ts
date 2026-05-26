'use server';

import prisma from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { serializePrisma } from '@/lib/serialize';
import { getSession } from '@/lib/session';

const maquinaSchema = z.object({
  co_cliente: z.coerce.number().optional().nullable(),
  ds_equipamento: z.string().min(2, 'Equipamento deve ter no mínimo 2 caracteres'),
  ds_problema: z.string().optional().nullable(),
  st_status: z.string().default('Aguardando'),
  co_responsavel: z.coerce.number().optional().nullable(),
});

export async function createMaquinaBancada(data: z.infer<typeof maquinaSchema>) {
  try {
    const session = await getSession();
    if (!session?.userParams?.isAdmin) {
      return { success: false, message: 'Permissão negada' };
    }

    const validated = maquinaSchema.parse(data);

    const maquina = await prisma.tb_maquina_bancada.create({
      data: {
        ...validated,
        dt_entrada: new Date(),
      },
    });

    revalidatePath('/cadastros/maquina-bancada');
    return { success: true, data: serializePrisma(maquina) };
  } catch (error: any) {
    return { success: false, message: error.message || 'Erro ao registrar máquina' };
  }
}

export async function getMaquinasBancada() {
  try {
    const session = await getSession();
    if (!session?.userParams) {
      return { success: false, message: 'Não autorizado' };
    }

    const maquinas = await prisma.tb_maquina_bancada.findMany({
      include: {
        cliente: true,
        responsavel: true,
      },
      orderBy: { dt_entrada: 'desc' },
    });

    return { success: true, data: serializePrisma(maquinas) };
  } catch (error: any) {
    return { success: false, message: 'Erro ao buscar dados' };
  }
}

export async function updateMaquinaStatus(co_seq_maquina: number, status: string) {
  try {
    const session = await getSession();
    if (!session?.userParams?.isAdmin) {
      return { success: false, message: 'Permissão negada' };
    }

    const maquina = await prisma.tb_maquina_bancada.update({
      where: { co_seq_maquina },
      data: { st_status: status },
    });

    revalidatePath('/cadastros/maquina-bancada');
    return { success: true, data: serializePrisma(maquina) };
  } catch (error: any) {
    return { success: false, message: error.message || 'Erro ao atualizar máquina' };
  }
}

export async function deleteMaquinaBancada(co_seq_maquina: number) {
  try {
    const session = await getSession();
    if (!session?.userParams?.isAdmin) {
      return { success: false, message: 'Permissão negada' };
    }

    await prisma.tb_maquina_bancada.delete({
      where: { co_seq_maquina },
    });

    revalidatePath('/cadastros/maquina-bancada');
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error.message || 'Erro ao excluir' };
  }
}

'use server';

import prisma from '@/lib/prisma';
import { ensureAuthenticated } from '@/lib/auth-guards';
import { serializePrisma } from '@/lib/serialize';
import { revalidatePath } from 'next/cache';

export async function getProposals() {
  try {
    await ensureAuthenticated();
    const proposals = await prisma.tb_proposta_rapida.findMany({
      include: {
        cliente: true
      },
      orderBy: { dt_criacao: 'desc' }
    });
    return { success: true, proposals: serializePrisma(proposals) };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function upsertProposal(data: any) {
  try {
    await ensureAuthenticated();
    const { co_seq_proposta, co_cliente, no_cliente_avulso, ds_equipamento, ds_servico, nu_valor, dt_validade, st_status } = data;

    const payload = {
      co_cliente: co_cliente ? parseInt(co_cliente) : null,
      no_cliente_avulso: co_cliente ? null : no_cliente_avulso,
      ds_equipamento,
      ds_servico,
      nu_valor: parseFloat(nu_valor),
      dt_validade: dt_validade ? new Date(dt_validade) : null,
      st_status: st_status || 'Pendente',
    };

    if (co_seq_proposta) {
      await prisma.tb_proposta_rapida.update({
        where: { co_seq_proposta: parseInt(co_seq_proposta) },
        data: payload
      });
    } else {
      await prisma.tb_proposta_rapida.create({
        data: payload
      });
    }

    revalidatePath('/propostas');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteProposal(id: number) {
  try {
    await ensureAuthenticated();
    await prisma.tb_proposta_rapida.delete({
      where: { co_seq_proposta: id }
    });
    revalidatePath('/propostas');
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAuthenticated, ensureAdmin } from "@/lib/auth-guards";

/**
 * BUSCAR TODOS OS TIPOS DE SERVIÇO
 */
export async function getTiposServico() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_tipo_servico.findMany({
      orderBy: { ds_tipo_servico: 'asc' },
      include: {
        _count: {
          select: { ordens_servico: true }
        }
      }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * BUSCAR ORDENS DE SERVIÇO POR TIPO
 */
export async function getOrdensServicoByTipoId(id: number) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_ordem_servico.findMany({
      where: { co_tipo_servico: id },
      take: 200,
      orderBy: { dt_inicio: 'desc' },
      select: {
        co_seq_ordem_servico: true,
        nu_chamado: true,
        ds_problema: true,
        st_resolvido: true,
        dt_inicio: true
      }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * CRIAR TIPO DE SERVIÇO
 */
export async function createTipoServico(nome: string) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_servico.create({
      data: { ds_tipo_servico: nome }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * ATUALIZAR TIPO DE SERVIÇO
 */
export async function updateTipoServico(id: number, nome: string) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_servico.update({
      where: { co_seq_tipo_servico: id },
      data: { ds_tipo_servico: nome }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * EXCLUIR TIPO DE SERVIÇO
 */
export async function deleteTipoServico(id: number) {
  try {
    await ensureAdmin();
    // Check for O.S. linked
    const count = await prisma.tb_ordem_servico.count({
      where: { co_tipo_servico: id }
    });
    
    if (count > 0) {
      return { success: false, error: `Existem ${count} ordens de serviço vinculadas a este tipo. Exclusão bloqueada.` };
    }

    await prisma.tb_tipo_servico.delete({
      where: { co_seq_tipo_servico: id }
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

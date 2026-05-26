'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAuthenticated, ensureAdmin } from "@/lib/auth-guards";

/**
 * BUSCAR HISTÓRICO DE VALORES DE GASOLINA
 */
export async function getGasolinaHistorico() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_gasolina.findMany({
      orderBy: { co_seq_gasolina: 'desc' },
      take: 200
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * CRIAR LANÇAMENTO DE GASOLINA
 */
export async function createGasolina(data: string, valor: number) {
  try {
    await ensureAdmin();
    const res = await prisma.tb_gasolina.create({
      data: {
        dt_gasolina: new Date(data),
        nu_valor: valor
      }
    });
    return serializePrisma({ success: true, data: res });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * ATUALIZAR LANÇAMENTO DE GASOLINA
 */
export async function updateGasolina(id: number, data: string, valor: number) {
  try {
    await ensureAdmin();
    const res = await prisma.tb_gasolina.update({
      where: { co_seq_gasolina: id },
      data: {
        dt_gasolina: new Date(data),
        nu_valor: valor
      }
    });
    return serializePrisma({ success: true, data: res });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * EXCLUIR LANÇAMENTO DE GASOLINA
 */
export async function deleteGasolina(id: number) {
  try {
    await ensureAdmin();
    await prisma.tb_gasolina.delete({
      where: { co_seq_gasolina: id }
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

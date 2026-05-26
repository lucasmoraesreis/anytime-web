'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAuthenticated, ensureAdmin } from "@/lib/auth-guards";

/**
 * BUSCAR VEÍCULOS
 */
export async function getVeiculos() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_veiculo.findMany({ 
      orderBy: { co_seq_veiculo: 'desc' } 
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * CRIAR NOVO VEÍCULO
 * (Ajustado para aceitar argumentos posicionais do VeiculoClient)
 */
export async function createVeiculo(marca: string | null, modelo: string, consumo: number | null) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_veiculo.create({
      data: {
        ds_marca: marca,
        ds_modelo: modelo,
        nu_consumo: consumo,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * ATUALIZAR VEÍCULO EXISTENTE
 * (Ajustado para aceitar argumentos posicionais do VeiculoClient)
 */
export async function updateVeiculo(id: number, marca: string | null, modelo: string, consumo: number | null) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_veiculo.update({
      where: { co_seq_veiculo: id },
      data: {
        ds_marca: marca,
        ds_modelo: modelo,
        nu_consumo: consumo,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * EXCLUIR VEÍCULO
 */
export async function deleteVeiculo(id: number) {
  try {
    await ensureAdmin();
    await prisma.tb_veiculo.delete({ 
      where: { co_seq_veiculo: id } 
    });
    return { success: true };
  } catch (e: any) {
    // Caso tenha registros vinculados, o prisma impede via restrição de chave estrangeira
    return { 
      success: false, 
      error: "Este veículo não pode ser excluído pois existem registros de combustível ou uso vinculados a ele." 
    };
  }
}

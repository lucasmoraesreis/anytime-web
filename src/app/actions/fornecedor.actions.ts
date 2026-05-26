"use server";

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";

import { ensureAdmin } from "@/lib/auth-guards";

async function requireAccess() {
  return await ensureAdmin();
}

export async function getFornecedores() {
  try {
    await requireAccess();
    const data = await prisma.tb_pessoa_juridica.findMany({
      where: { st_fornecedor: "S" },
      orderBy: { no_razao_social: "asc" },
      select: {
        co_seq_pessoa_juridica: true,
        no_razao_social: true,
        no_fantasia: true,
        ds_endereco: true,
        ds_bairro: true,
        ds_cidade: true,
        ds_uf: true,
        telefones: {
          include: { tipo: true }
        }
      }
    });

    const formatted = data.map(d => ({
      id: d.co_seq_pessoa_juridica,
      nome: d.no_razao_social || d.no_fantasia || "Sem Nome",
      endereco: [d.ds_endereco, d.ds_bairro, d.ds_cidade, d.ds_uf].filter(Boolean).join(" - "),
      telefones: d.telefones
    }));

    return { success: true, data: formatted };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function toggleFornecedorStatus(id: number, remove: boolean) {
  try {
    await requireAccess();
    if (remove) {
      await prisma.tb_pessoa_juridica.update({
        where: { co_seq_pessoa_juridica: id },
        data: { st_fornecedor: "N" } // instead of deleting the company, we just revoke the fornecedor status to avoid breaking OS relationships
      });
    }
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

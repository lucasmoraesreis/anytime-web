"use server";

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAdmin } from "@/lib/auth-guards";

// === CLIENTES / PESSOA JURÍDICA ===
export async function getClientes() {
  try {
    await ensureAdmin();
    const clientes = await prisma.tb_pessoa_juridica.findMany({
      take: 50,
      orderBy: { co_seq_pessoa_juridica: "desc" },
    });
    return serializePrisma({ success: true, data: clientes });
  } catch (error: any) {
    console.error("Erro ao buscar clientes:", error);
    return { success: false, error: error.message };
  }
}

export async function createCliente(formData: FormData) {
  try {
    await ensureAdmin();
    const no_razao_social = formData.get("rz_social") as string;
    const no_fantasia = formData.get("nm_fantasia") as string;
    const nu_cnpj = formData.get("nu_cnpj") as string;

    const cliente = await prisma.tb_pessoa_juridica.create({
      data: {
        no_razao_social,
        no_fantasia,
        nu_cnpj,
      },
    });

    return serializePrisma({ success: true, data: cliente });
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// === ORDEM DE SERVIÇO / CHAMADOS ===
export async function getOrdensDeServico() {
  try {
    await ensureAdmin();
    const ordens = await prisma.tb_ordem_servico.findMany({
      take: 50,
      orderBy: { dt_inicio: "desc" },
      include: {
        cliente: true,
        tecnico: true,
        tipo: true,
      },
    });
    return serializePrisma({ success: true, data: ordens });
  } catch (error: any) {
    console.error("Erro ao buscar OS:", error);
    return { success: false, error: error.message };
  }
}

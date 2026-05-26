'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAuthenticated } from "@/lib/auth-guards";

export async function getClients() {
  try {
    await ensureAuthenticated();

    const clients = await prisma.tb_pessoa_juridica.findMany({
      orderBy: { no_razao_social: 'asc' }
    });

    return clients.map(c => ({
      id: c.co_seq_pessoa_juridica,
      ...c
    }));
  } catch (err) {
    console.error("Erro ao buscar clientes:", err);
    return [];
  }
}

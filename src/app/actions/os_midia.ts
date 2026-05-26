"use server";

import prisma from "@/lib/prisma";
import { ensureAuthenticated } from "@/lib/auth-guards";
import { getSession } from "@/lib/session";
import { serializePrisma } from "@/lib/serialize";

export async function getOsMidias(osId: number) {
  try {
    await ensureAuthenticated();
    // Bypass Prisma Client model with Raw Query if client generation was blocked
    const data = await prisma.$queryRawUnsafe(
      `SELECT * FROM tb_os_midia WHERE co_ordem_servico = ? ORDER BY dt_upload DESC`,
      osId
    );
    return { success: true, data: serializePrisma(data) };
  } catch (e: any) {
    console.error("DEBUG [getOsMidias] error:", e);
    return { success: false, error: e.message };
  }
}

export async function addOsMidia(osId: number, url: string, originalName: string, extension: string) {
  try {
    await ensureAuthenticated();
    // Bypass Prisma Client model with Raw Insert if client generation was blocked
    const dt_upload = new Date().toISOString();
    await prisma.$executeRawUnsafe(
      `INSERT INTO tb_os_midia (co_ordem_servico, ds_arquivo_url, ds_nome_original, ds_extensao) VALUES (?, ?, ?, ?)`,
      osId, url, originalName, extension.toLowerCase()
    );
    
    // Get back what we inserted to return it
    const data = await prisma.$queryRawUnsafe(
      `SELECT * FROM tb_os_midia WHERE co_ordem_servico = ? AND ds_arquivo_url = ? LIMIT 1`,
      osId, url
    );
    
    return { success: true, data: (data as any)[0] };
  } catch (e: any) {
    console.error("DEBUG [addOsMidia] error:", e);
    return { success: false, error: e.message };
  }
}

export async function deleteOsMidia(midiaId: number) {
  try {
    await ensureAuthenticated();
    await prisma.$executeRawUnsafe(
      `DELETE FROM tb_os_midia WHERE co_seq_midia = ?`,
      midiaId
    );
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

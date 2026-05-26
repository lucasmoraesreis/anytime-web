'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAuthenticated, ensureAdmin } from "@/lib/auth-guards";

/**
 * BUSCAR CATEGORIAS EM FORMATO DE ÁRVORE (HIERARQUIA)
 */
export async function getProblemasHierarchy() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_categoria_problema.findMany({
      orderBy: { ds_categoria_problema: 'asc' }
    });

    // Transform flattening to tree structure
    const map = new Map<number, any>();
    const tree: any[] = [];

    data.forEach((item) => {
      map.set(item.co_seq_categoria_problema, { ...item, children: [] });
    });

    data.forEach((item) => {
      const node = map.get(item.co_seq_categoria_problema);
      if (item.co_categoria_problema && map.has(item.co_categoria_problema)) {
        map.get(item.co_categoria_problema).children.push(node);
      } else {
        tree.push(node);
      }
    });

    return serializePrisma({ success: true, data: tree });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * CRIAR CATEGORIA DE PROBLEMA
 */
export async function createProblema(nome: string, parentId: number | null = null) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_categoria_problema.create({
      data: {
        ds_categoria_problema: nome,
        co_categoria_problema: parentId
      }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * ATUALIZAR CATEGORIA DE PROBLEMA
 */
export async function updateProblema(id: number, nome: string) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_categoria_problema.update({
      where: { co_seq_categoria_problema: id },
      data: { ds_categoria_problema: nome }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * EXCLUIR CATEGORIA DE PROBLEMA
 */
export async function deleteProblema(id: number) {
  try {
    await ensureAdmin();
    // Check if it has children first
    const children = await prisma.tb_categoria_problema.count({
      where: { co_categoria_problema: id }
    });
    
    if (children > 0) {
      return { success: false, error: "Esta categoria possui subitens vinculados. Exclua as subcategorias primeiro." };
    }

    await prisma.tb_categoria_problema.delete({
      where: { co_seq_categoria_problema: id }
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: "Não foi possível excluir. Talvez existam ordens de serviço vinculadas a esta categoria." };
  }
}

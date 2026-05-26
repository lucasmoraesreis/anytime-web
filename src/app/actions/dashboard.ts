'use server'

import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session';
import { serializePrisma } from '@/lib/serialize';
import { ensureAuthenticated } from "@/lib/auth-guards";

export async function getDashboardStats() {
  try {
    const session = await ensureAuthenticated();
    const { isAdmin, role, techId, companyIds } = session.userParams;

    let whereClauseAbertas: any = { 
      st_resolvido: 'N',
      intervencoes: { none: {} } // Filtro Refinado
    };
    let whereClauseTotal: any = {};

    if (!isAdmin) {
      if (role === 'CLIENT') {
        whereClauseAbertas.co_cliente = { in: companyIds || [] };
        whereClauseTotal.co_cliente = { in: companyIds || [] };
      } else if (role === 'TECHNICIAN' && techId) {
        whereClauseAbertas.OR = [
          { co_tecnico_responsavel: techId },
          { tecnicos_adicionais: { some: { co_funcionario: techId } } }
        ];
        whereClauseTotal.OR = [
          { co_tecnico_responsavel: techId },
          { tecnicos_adicionais: { some: { co_funcionario: techId } } }
        ];
      }
    }

    const abertas = await prisma.tb_ordem_servico.count({
      where: whereClauseAbertas
    });
    const total = await prisma.tb_ordem_servico.count({
      where: whereClauseTotal
    });
    
    return serializePrisma({ abertas, total });
  } catch (err) {
    console.error("Erro ao buscar dashboard:", err);
    return { abertas: 0, total: 0 };
  }
}

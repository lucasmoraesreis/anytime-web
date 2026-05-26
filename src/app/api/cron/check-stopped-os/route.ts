/**
 * @fileOverview  Rotina detectora de O.S. paradas.
 *
 *  Critério "parada":
 *    - st_resolvido = 'N'
 *    - NÃO possui intervenção nos últimos `STALE_DAYS` dias
 *    - possui técnico responsável (senão não há pra quem avisar)
 *
 *  Pode ser disparada de duas formas:
 *    1. Agendador externo (Vercel Cron, GitHub Actions, cron Linux, etc.)
 *       chamando GET /api/cron/check-stopped-os com header
 *       `Authorization: Bearer ${CRON_SECRET}`.
 *    2. Manualmente por um admin (útil em testes/debug).
 *
 *  NUNCA deixe este endpoint público sem o CRON_SECRET — disparar
 *  e-mails em massa consome créditos Resend e irrita clientes.
 */

import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { notifyStoppedOs } from '@/lib/email/notifications';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** O.S. é considerada "parada" se não teve intervenção em N dias. */
const STALE_DAYS = 3;

/** Valida o chamador: CRON_SECRET OU sessão admin. */
async function isAuthorized(req: NextRequest): Promise<boolean> {
  const auth = req.headers.get('authorization');
  if (auth && process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) {
    return true;
  }
  // Fallback: admin autenticado pode disparar manualmente.
  try {
    const { getSession } = await import('@/lib/session');
    const s = await getSession();
    return !!s?.userParams?.isAdmin;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - STALE_DAYS);

  // Buscar O.S. abertas com técnico definido.
  const openOs = await prisma.tb_ordem_servico.findMany({
    where: {
      st_resolvido: 'N',
      co_tecnico_responsavel: { not: null },
      exclusao: null, // não avisar sobre excluídas
    },
    select: {
      co_seq_ordem_servico: true,
      nu_chamado: true,
      dt_inicio: true,
      intervencoes: {
        orderBy: { dt_intervencao: 'desc' },
        take: 1,
        select: { dt_intervencao: true },
      },
    },
  });

  const candidates = openOs.filter((o) => {
    const lastInt = o.intervencoes[0]?.dt_intervencao ?? o.dt_inicio ?? null;
    if (!lastInt) return true; // nunca teve intervenção nem data de início: avisa
    return new Date(lastInt) < cutoff;
  });

  const results: Array<{ osId: number; nu_chamado: string; ok: boolean; reason?: string }> = [];

  // Envia sequencialmente para não estourar rate-limit do Resend.
  for (const os of candidates) {
    const lastInt = os.intervencoes[0]?.dt_intervencao ?? os.dt_inicio;
    const daysStopped = lastInt
      ? Math.floor((Date.now() - new Date(lastInt).getTime()) / (1000 * 60 * 60 * 24))
      : STALE_DAYS;

    const res = await notifyStoppedOs({ osId: os.co_seq_ordem_servico, daysStopped });
    results.push({
      osId: os.co_seq_ordem_servico,
      nu_chamado: os.nu_chamado,
      ok: !!res.ok,
      reason: 'reason' in res ? res.reason : undefined,
    });
  }

  return NextResponse.json({
    scanned: openOs.length,
    stale: candidates.length,
    sent: results.filter((r) => r.ok).length,
    failed: results.filter((r) => !r.ok),
    results,
  });
}

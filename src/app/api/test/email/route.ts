/**
 * @fileOverview  GET /api/test/email?to=alguem@dominio.com
 *
 *  Endpoint de diagnóstico SOMENTE para admin autenticado.
 *  Envia um e-mail de teste usando o template de "movimentação de ticket"
 *  para validar se a chave Resend e o domínio remetente estão OK.
 *
 *  Remover ou proteger ainda mais em produção.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ensureAdmin } from '@/lib/auth-guards';
import { sendEmail } from '@/lib/email/resend';
import { renderTicketUpdateEmail } from '@/lib/email/templates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await ensureAdmin();
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }

  const to = req.nextUrl.searchParams.get('to');
  if (!to || !/^\S+@\S+\.\S+$/.test(to)) {
    return NextResponse.json(
      { error: 'Informe um e-mail válido via ?to=' },
      { status: 400 },
    );
  }

  const tpl = renderTicketUpdateEmail({
    clientName: 'Equipe Anytime',
    osNumber: 'TEST/0001',
    updateKind: 'created',
    summary:
      'Este é um e-mail de teste disparado pelo endpoint /api/test/email. Se você está lendo isto, a integração com Resend está funcionando.',
    actorName: 'Sistema de diagnóstico',
    occurredAt: new Date(),
    osUrl: (process.env.APP_URL || 'http://localhost:9002') + '/chamados',
  });

  const result = await sendEmail({ to, ...tpl });

  return NextResponse.json({
    ok: result.ok,
    dryRun: !!result.dryRun,
    id: result.id,
    error: result.error,
    envConfigured: {
      RESEND_API_KEY: !!process.env.RESEND_API_KEY,
      RESEND_FROM_EMAIL: !!process.env.RESEND_FROM_EMAIL,
    },
  });
}

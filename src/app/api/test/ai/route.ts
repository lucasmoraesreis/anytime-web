/**
 * @fileOverview  GET /api/test/ai
 *
 *  Endpoint de diagnóstico que exercita o Load Balancer com um prompt
 *  fixo em cada provedor configurado, reportando quais respondem OK,
 *  quais falham e qual é a latência de cada um.
 *
 *  Admin-only. Útil pra debugar configuração de chaves e endpoints.
 */

import { NextResponse } from 'next/server';
import { ensureAdmin } from '@/lib/auth-guards';
import { getConfiguredProviders } from '@/lib/ai/providers';
import { chatWithFallback } from '@/lib/ai/router';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureAdmin();
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 403 });
  }

  const providers = getConfiguredProviders();
  const results: Array<{
    provider: string;
    label: string;
    ok: boolean;
    latencyMs?: number;
    content?: string;
    error?: string;
  }> = [];

  // Testa cada provedor isoladamente (forceProvider).
  for (const p of providers) {
    try {
      const res = await chatWithFallback(
        [
          { role: 'system', content: 'Responda em 1 linha curta.' },
          { role: 'user', content: 'Diga apenas "OK" se você está funcionando.' },
        ],
        { forceProvider: p.id, maxTokens: 50 },
      );
      results.push({
        provider: res.provider,
        label: p.label,
        ok: true,
        latencyMs: res.latencyMs,
        content: res.content.slice(0, 200),
      });
    } catch (err: any) {
      results.push({
        provider: p.id,
        label: p.label,
        ok: false,
        error: err?.message ?? String(err),
      });
    }
  }

  return NextResponse.json({
    totalConfigured: providers.length,
    totalWorking: results.filter((r) => r.ok).length,
    results,
  });
}

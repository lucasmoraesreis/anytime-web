/**
 * @fileOverview  Load Balancer multi-provedor para IA.
 *
 *  Fluxo a cada pergunta:
 *    1. Obtém a lista de provedores configurados, ordenada por prioridade
 *       E por saúde (provedores em "cooldown" por rate-limit vão pro fim).
 *    2. Tenta o primeiro. Em caso de 429 / 5xx / timeout / erro de rede,
 *       registra a falha em tb_ia_provedor_status e passa pro próximo.
 *    3. Se TODOS falharem, lança AllProvidersFailedError com detalhe
 *       por provedor.
 *
 *  Notas de design:
 *    - Usa `fetch` nativo do Node 18+ (Next.js 14+) — sem SDK adicional.
 *    - Sem retry no mesmo provedor: o "retry" é ir pro próximo.
 *      Isso evita amplificar um 429 (e é o comportamento pedido).
 *    - AbortController garante timeout duro por provedor.
 *    - Telemetria gravada em `tb_ia_provedor_status` via upsert.
 */

import prisma from '@/lib/prisma';
import {
  ChatMessage,
  OpenAIChatPayload,
  ProviderDefinition,
  getApiKey,
  getConfiguredProviders,
} from './providers';

/** Janela de "cooldown" após um 429 — provedor é despriorizado por este tempo */
const RATE_LIMIT_COOLDOWN_MS = 60_000;

export interface ChatRouterOptions {
  temperature?: number;
  maxTokens?: number;
  /** se informado, força um provedor específico (útil em testes) */
  forceProvider?: string;
  /** override do modelo */
  model?: string;
}

export interface ChatRouterResult {
  provider: string;
  model: string;
  content: string;
  latencyMs: number;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  /** lista de provedores que falharam antes do sucesso, para log */
  attempts: Array<{ provider: string; error: string; status?: number }>;
}

export class AllProvidersFailedError extends Error {
  public readonly attempts: Array<{ provider: string; error: string; status?: number }>;
  constructor(attempts: ChatRouterResult['attempts']) {
    super(`Todos os ${attempts.length} provedores de IA falharam.`);
    this.name = 'AllProvidersFailedError';
    this.attempts = attempts;
  }
}

/* ------------------------------------------------------------------ */
/*  Ordenação por saúde                                               */
/* ------------------------------------------------------------------ */

async function orderByHealth(providers: ProviderDefinition[]): Promise<ProviderDefinition[]> {
  try {
    const statuses = await prisma.tb_ia_provedor_status.findMany({
      where: { ds_provedor: { in: providers.map((p) => p.id) } },
    });

    const byId = new Map(statuses.map((s) => [s.ds_provedor, s]));
    const now = Date.now();

    return [...providers].sort((a, b) => {
      const sa = byId.get(a.id);
      const sb = byId.get(b.id);

      // Provedores desativados manualmente vão pro fim
      const aOff = sa?.st_ativo === 'N' ? 1 : 0;
      const bOff = sb?.st_ativo === 'N' ? 1 : 0;
      if (aOff !== bOff) return aOff - bOff;

      // Em cooldown (rate-limit recente) também vão pro fim
      const aCooling = sa?.dt_ultimo_rate_limit
        ? now - sa.dt_ultimo_rate_limit.getTime() < RATE_LIMIT_COOLDOWN_MS
        : false;
      const bCooling = sb?.dt_ultimo_rate_limit
        ? now - sb.dt_ultimo_rate_limit.getTime() < RATE_LIMIT_COOLDOWN_MS
        : false;
      if (aCooling !== bCooling) return aCooling ? 1 : -1;

      // Desempate pela prioridade declarada
      return a.priority - b.priority;
    });
  } catch (err) {
    // Se a telemetria falhar (ex: migration ainda não rodou), seguimos
    // com a ordem estática de prioridade.
    console.warn('[AI Router] telemetria indisponível, usando ordem estática:', err);
    return providers;
  }
}

/* ------------------------------------------------------------------ */
/*  Chamada a UM provedor                                             */
/* ------------------------------------------------------------------ */

interface ProviderCallResult {
  content: string;
  model?: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

async function callProvider(
  provider: ProviderDefinition,
  messages: ChatMessage[],
  opts: ChatRouterOptions,
): Promise<ProviderCallResult> {
  const apiKey = getApiKey(provider);

  const payload: OpenAIChatPayload = {
    model: opts.model ?? provider.defaultModel,
    messages,
    temperature: opts.temperature ?? 0.4,
    max_tokens: opts.maxTokens ?? 1024,
    stream: false,
  };

  const body = provider.adaptRequest ? provider.adaptRequest(payload) : payload;

  const headers = provider.buildHeaders
    ? provider.buildHeaders(apiKey)
    : { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), provider.timeoutMs);

  try {
    const res = await fetch(provider.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      // Lê corpo do erro para log (sem logar a chave!)
      let errBody = '';
      try {
        errBody = await res.text();
      } catch {}
      const err = new Error(
        `[${provider.id}] HTTP ${res.status} ${res.statusText}: ${errBody.slice(0, 500)}`,
      );
      (err as any).status = res.status;
      throw err;
    }

    const raw = await res.json();
    const extract = provider.extractContent!;
    const parsed = extract(raw);

    if (!parsed.content) {
      throw new Error(`[${provider.id}] resposta vazia (payload: ${JSON.stringify(raw).slice(0, 300)})`);
    }

    return parsed;
  } finally {
    clearTimeout(timeoutId);
  }
}

/* ------------------------------------------------------------------ */
/*  Telemetria                                                        */
/* ------------------------------------------------------------------ */

async function recordOutcome(
  providerId: string,
  outcome: 'success' | 'rate_limit' | 'failure',
  latencyMs?: number,
): Promise<void> {
  try {
    const existing = await prisma.tb_ia_provedor_status.findUnique({
      where: { ds_provedor: providerId },
    });

    const data: any = {};
    if (outcome === 'success') {
      data.nu_sucessos = (existing?.nu_sucessos ?? 0) + 1;
      data.dt_ultimo_sucesso = new Date();
      if (latencyMs != null) {
        // média móvel simples
        const prev = existing?.nu_latencia_media_ms ?? latencyMs;
        data.nu_latencia_media_ms = Math.round(prev * 0.7 + latencyMs * 0.3);
      }
    } else if (outcome === 'rate_limit') {
      data.nu_rate_limits = (existing?.nu_rate_limits ?? 0) + 1;
      data.dt_ultimo_rate_limit = new Date();
    } else {
      data.nu_falhas = (existing?.nu_falhas ?? 0) + 1;
    }

    await prisma.tb_ia_provedor_status.upsert({
      where: { ds_provedor: providerId },
      create: { ds_provedor: providerId, st_ativo: 'S', ...data },
      update: data,
    });
  } catch (err) {
    // Nunca deixar telemetria derrubar uma resposta ao usuário
    console.warn('[AI Router] falha ao gravar telemetria:', err);
  }
}

/* ------------------------------------------------------------------ */
/*  Função pública: chat com fallback                                 */
/* ------------------------------------------------------------------ */

/**
 * Envia `messages` para o primeiro provedor saudável.
 * Em caso de 429/5xx/timeout, passa pro próximo automaticamente.
 *
 * Erros classificados como "transitórios" (retentáveis noutro provedor):
 *   - HTTP 408, 429, 500, 502, 503, 504
 *   - AbortError (timeout)
 *   - Qualquer erro de rede (fetch failed / ECONNRESET / etc.)
 *
 * Erros 4xx definitivos (401, 403, etc.) TAMBÉM disparam fallback —
 * porque significam que ESTE provedor está mal configurado, e ainda
 * há chance de outro responder.
 */
export async function chatWithFallback(
  messages: ChatMessage[],
  opts: ChatRouterOptions = {},
): Promise<ChatRouterResult> {
  let providers = getConfiguredProviders();

  if (opts.forceProvider) {
    providers = providers.filter((p) => p.id === opts.forceProvider);
  }

  if (providers.length === 0) {
    throw new Error(
      '[AI Router] Nenhum provedor configurado. Defina pelo menos uma das variáveis: ' +
        'GROQ_API_KEY, OPENAI_API_KEY, DEEPSEEK_API_KEY, ZAI_API_KEY, MINIMAX_API_KEY, OLLAMA_API_KEY.',
    );
  }

  const ordered = await orderByHealth(providers);
  const attempts: ChatRouterResult['attempts'] = [];

  for (const provider of ordered) {
    const start = Date.now();
    try {
      const result = await callProvider(provider, messages, opts);
      const latencyMs = Date.now() - start;
      await recordOutcome(provider.id, 'success', latencyMs);

      return {
        provider: provider.id,
        model: result.model ?? opts.model ?? provider.defaultModel,
        content: result.content,
        latencyMs,
        usage: result.usage,
        attempts,
      };
    } catch (err: any) {
      const status: number | undefined = err?.status;
      const isRateLimit = status === 429;
      attempts.push({
        provider: provider.id,
        error: err?.message ?? String(err),
        status,
      });

      await recordOutcome(provider.id, isRateLimit ? 'rate_limit' : 'failure');

      // Para qualquer erro seguimos pro próximo provedor.
      // (Se no futuro você quiser parar em 400 "hard", filtre aqui.)
      continue;
    }
  }

  throw new AllProvidersFailedError(attempts);
}

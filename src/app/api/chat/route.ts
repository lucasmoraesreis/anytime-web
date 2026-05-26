/**
 * @fileOverview  POST /api/chat
 *
 *  Route Handler do Agente de IA Multi-Modelo.
 *  Encadeia: autenticação → carrega memória → chama Load Balancer → persiste.
 *
 *  Contrato:
 *    Request  (JSON):
 *      {
 *        "sessionId": "uuid"       // opcional; se ausente, é criado
 *        "message":   "string"      // mensagem atual do usuário
 *      }
 *
 *    Response (JSON, 200):
 *      {
 *        "sessionId": "uuid",
 *        "content":   "texto da resposta",
 *        "provider":  "groq",
 *        "model":     "llama-3.3-70b-versatile",
 *        "latencyMs": 842,
 *        "attempts":  [ ... ]       // provedores que falharam antes do sucesso
 *      }
 *
 *    Erros:
 *      401 — não autenticado
 *      400 — payload inválido
 *      503 — todos os provedores falharam (com detalhe em `attempts`)
 *      500 — erro inesperado
 */

import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getSession } from '@/lib/session';
import {
  buildConversationContext,
  saveUserMessage,
  saveAssistantMessage,
  saveFailedAttempt,
} from '@/lib/ai/memory';
import { chatWithFallback, AllProvidersFailedError } from '@/lib/ai/router';

// Route Handlers no App Router rodam em Node (não Edge) por padrão — precisamos
// de Node pra ter Prisma + crypto.randomUUID + fetch longo de 45s.
export const runtime = 'nodejs';

// Limite prudente para evitar abuso/payload gigante.
const MAX_MESSAGE_LENGTH = 8_000;

export async function POST(req: NextRequest) {
  // 1. Autenticação
  const session = await getSession();
  if (!session?.userParams?.id) {
    return NextResponse.json(
      { error: 'Não autenticado.' },
      { status: 401 },
    );
  }
  const userId: number = session.userParams.id;

  // 2. Parse e validação
  let body: { sessionId?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return NextResponse.json({ error: 'Campo "message" é obrigatório.' }, { status: 400 });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Mensagem excede o limite de ${MAX_MESSAGE_LENGTH} caracteres.` },
      { status: 400 },
    );
  }

  // Valida sessionId: se veio, tem que ser UUID-ish; senão cria um.
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const sessionId =
    body.sessionId && UUID_REGEX.test(body.sessionId) ? body.sessionId : randomUUID();

  try {
    // 3. Persiste a mensagem do usuário ANTES de chamar a IA.
    //    Se a IA falhar, a pergunta fica gravada para auditoria.
    await saveUserMessage({ userId, sessionId, content: message });

    // 4. Monta o contexto (system prompt + perfil + histórico + nova msg).
    const messages = await buildConversationContext({
      userId,
      sessionId,
      userMessage: message,
    });

    // 5. Chama o Load Balancer (Groq → DeepSeek → ... → Ollama).
    const result = await chatWithFallback(messages, {
      temperature: 0.4,
      maxTokens: 1024,
    });

    // 6. Registra falhas intermediárias (se houve fallback).
    await Promise.all(
      result.attempts.map((a) =>
        saveFailedAttempt({
          userId,
          sessionId,
          provider: a.provider,
          errorMessage: a.error,
        }),
      ),
    );

    // 7. Persiste a resposta do assistente.
    await saveAssistantMessage({
      userId,
      sessionId,
      content: result.content,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      usage: result.usage,
    });

    return NextResponse.json({
      sessionId,
      content: result.content,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      attempts: result.attempts,
    });
  } catch (err: any) {
    if (err instanceof AllProvidersFailedError) {
      console.error('[api/chat] todos os provedores falharam:', err.attempts);
      return NextResponse.json(
        {
          error: 'Todos os provedores de IA estão indisponíveis no momento. Tente novamente em alguns instantes.',
          attempts: err.attempts,
        },
        { status: 503 },
      );
    }

    console.error('[api/chat] erro inesperado:', err);
    return NextResponse.json(
      { error: 'Erro interno ao processar a mensagem.' },
      { status: 500 },
    );
  }
}

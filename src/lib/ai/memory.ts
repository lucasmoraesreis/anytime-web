/**
 * @fileOverview  Camada de memória do Agente de IA.
 *
 *  Responsabilidades:
 *    - Montar o array de mensagens que vai pro Load Balancer:
 *        [ system prompt global + perfil do usuário ]
 *        + [ histórico recente da sessão (últimas N mensagens) ]
 *        + [ mensagem atual do usuário ]
 *    - Persistir cada mensagem (user e assistant) em tb_ia_interacao.
 *    - Garantir um único registro em tb_ia_perfil_usuario por usuário.
 *
 *  Estratégia de janela de contexto:
 *    - Limite por quantidade: últimas `HISTORY_MESSAGE_LIMIT` mensagens.
 *    - Limite por tamanho: se o histórico acumulado ultrapassar
 *      `HISTORY_CHAR_LIMIT` caracteres, vai derrubando as mais antigas.
 *    - Isso evita estouro de token em provedores com janela menor.
 */

import prisma from '@/lib/prisma';
import type { ChatMessage } from './providers';

/** Quantas mensagens trazer do histórico (cada turno = 1 user + 1 assistant = 2). */
const HISTORY_MESSAGE_LIMIT = 20;

/** Budget de caracteres do histórico — ~1 char = ~0.25 token. 20k chars ≈ 5k tokens. */
const HISTORY_CHAR_LIMIT = 20_000;

/* ------------------------------------------------------------------ */
/*  System prompt global                                              */
/* ------------------------------------------------------------------ */

const BASE_SYSTEM_PROMPT = `Você é o AnyAI, assistente oficial do sistema Anytime — uma plataforma de gestão de Ordens de Serviço (O.S.) usada por técnicos de campo e administradores.

Suas responsabilidades:
- Ajudar técnicos a redigir intervenções claras, técnicas e objetivas.
- Resumir chamados e sugerir próximos passos.
- Responder dúvidas sobre processos internos e funcionalidades do sistema.
- Analisar métricas e apontar padrões quando solicitado.

Regras de comunicação:
- Responda sempre em português do Brasil.
- Seja direto e sem enrolação. Técnicos estão em campo, geralmente com pressa.
- Se não souber algo específico do sistema, diga que não sabe — nunca invente.
- Use formatação Markdown simples (negrito, listas) quando ajudar a legibilidade, mas evite blocos gigantes de texto.`;

/**
 * Monta o system prompt incorporando o perfil do usuário (se houver).
 * É isso que simula "aprendizagem contínua": a cada call, a IA recebe
 * as notas acumuladas sobre o técnico.
 */
export function buildSystemPrompt(profile: {
  ds_tom_preferido?: string | null;
  ds_notas_perfil?: string | null;
  js_preferencias?: unknown;
} | null): string {
  if (!profile) return BASE_SYSTEM_PROMPT;

  const parts: string[] = [BASE_SYSTEM_PROMPT];

  if (profile.ds_tom_preferido) {
    parts.push(`\n\nTom preferido deste usuário: ${profile.ds_tom_preferido}.`);
  }

  if (profile.ds_notas_perfil) {
    parts.push(`\n\nNotas aprendidas sobre este usuário:\n${profile.ds_notas_perfil}`);
  }

  if (profile.js_preferencias && typeof profile.js_preferencias === 'string') {
    try {
      // JSON guardado como string no sqlite
      const parsed = JSON.parse(profile.js_preferencias);
      const serialized = JSON.stringify(parsed, null, 2);
      parts.push(`\n\nPreferências registradas:\n${serialized}`);
    } catch {
      // ignora perfil corrompido
    }
  }

  return parts.join('');
}

/* ------------------------------------------------------------------ */
/*  Perfil 1:1 — garante existência                                   */
/* ------------------------------------------------------------------ */

export async function getOrCreateUserProfile(userId: number) {
  const existing = await prisma.tb_ia_perfil_usuario.findUnique({
    where: { co_usuario: userId },
  });
  if (existing) return existing;

  return prisma.tb_ia_perfil_usuario.create({
    data: {
      co_usuario: userId,
      ds_idioma: 'pt-BR',
      nu_versao: 1,
    },
  });
}

/**
 * Atualiza o perfil — usado quando a IA chama uma tool de "lembrar preferência".
 * Incrementa `nu_versao` para auditoria.
 */
export async function updateUserProfile(
  userId: number,
  updates: {
    ds_tom_preferido?: string;
    ds_notas_perfil?: string;
    js_preferencias?: unknown;
  },
) {
  await getOrCreateUserProfile(userId);
  return prisma.tb_ia_perfil_usuario.update({
    where: { co_usuario: userId },
    data: {
      ...updates,
      js_preferencias: updates.js_preferencias ? JSON.stringify(updates.js_preferencias) : undefined,
      nu_versao: { increment: 1 },
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Histórico de conversa                                             */
/* ------------------------------------------------------------------ */

interface HistoryRow {
  ds_role: string;
  ds_conteudo: string;
  dt_criacao: Date;
}

/** Busca as últimas N mensagens desta sessão, já na ordem cronológica. */
async function loadSessionHistory(userId: number, sessionId: string): Promise<HistoryRow[]> {
  // Puxa as últimas N em ordem DESC e depois reverte — é mais barato que OFFSET.
  const latest = await prisma.tb_ia_interacao.findMany({
    where: {
      co_usuario: userId,
      co_sessao: sessionId,
      st_erro: 'N',
      ds_role: { in: ['user', 'assistant'] },
    },
    orderBy: { dt_criacao: 'desc' },
    take: HISTORY_MESSAGE_LIMIT,
    select: { ds_role: true, ds_conteudo: true, dt_criacao: true },
  });

  return latest.reverse();
}

/** Aplica o budget de caracteres, descartando as mais antigas se necessário. */
function trimToCharBudget(messages: ChatMessage[]): ChatMessage[] {
  let total = messages.reduce((sum, m) => sum + m.content.length, 0);
  if (total <= HISTORY_CHAR_LIMIT) return messages;

  const trimmed = [...messages];
  // Nunca descarta o system prompt (índice 0)
  while (total > HISTORY_CHAR_LIMIT && trimmed.length > 2) {
    const removed = trimmed.splice(1, 1)[0];
    total -= removed.content.length;
  }
  return trimmed;
}

/* ------------------------------------------------------------------ */
/*  Montagem do contexto completo                                     */
/* ------------------------------------------------------------------ */

/**
 * Monta o array de mensagens pronto pra mandar ao router:
 *   [system] + [histórico] + [nova mensagem do user]
 */
export async function buildConversationContext(opts: {
  userId: number;
  sessionId: string;
  userMessage: string;
}): Promise<ChatMessage[]> {
  const [profile, history] = await Promise.all([
    prisma.tb_ia_perfil_usuario.findUnique({ where: { co_usuario: opts.userId } }),
    loadSessionHistory(opts.userId, opts.sessionId),
  ]);

  const messages: ChatMessage[] = [
    { role: 'system', content: buildSystemPrompt(profile) },
    ...history.map((h) => ({
      role: (h.ds_role === 'user' ? 'user' : 'assistant') as ChatMessage['role'],
      content: h.ds_conteudo,
    })),
    { role: 'user', content: opts.userMessage },
  ];

  return trimToCharBudget(messages);
}

/* ------------------------------------------------------------------ */
/*  Persistência de mensagens                                         */
/* ------------------------------------------------------------------ */

export async function saveUserMessage(opts: {
  userId: number;
  sessionId: string;
  content: string;
}) {
  return prisma.tb_ia_interacao.create({
    data: {
      co_usuario: opts.userId,
      co_sessao: opts.sessionId,
      ds_role: 'user',
      ds_conteudo: opts.content,
    },
  });
}

export async function saveAssistantMessage(opts: {
  userId: number;
  sessionId: string;
  content: string;
  provider: string;
  model: string;
  latencyMs: number;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}) {
  return prisma.tb_ia_interacao.create({
    data: {
      co_usuario: opts.userId,
      co_sessao: opts.sessionId,
      ds_role: 'assistant',
      ds_conteudo: opts.content,
      ds_provedor: opts.provider,
      ds_modelo: opts.model,
      nu_latencia_ms: opts.latencyMs,
      nu_tokens_prompt: opts.usage?.prompt_tokens,
      nu_tokens_resposta: opts.usage?.completion_tokens,
    },
  });
}

/** Registra uma tentativa falha (para auditoria de rate-limit, timeouts, etc.). */
export async function saveFailedAttempt(opts: {
  userId: number;
  sessionId: string;
  provider: string;
  errorMessage: string;
}) {
  return prisma.tb_ia_interacao.create({
    data: {
      co_usuario: opts.userId,
      co_sessao: opts.sessionId,
      ds_role: 'system',
      ds_conteudo: `[falha ao chamar ${opts.provider}]`,
      ds_provedor: opts.provider,
      st_erro: 'S',
      ds_erro: opts.errorMessage.slice(0, 1000),
    },
  });
}

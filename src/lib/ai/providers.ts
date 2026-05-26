/**
 * @fileOverview  Matriz declarativa de provedores de IA.
 *
 * Cada provedor é descrito por um objeto `ProviderDefinition`.
 * O Router (router.ts) itera sobre esta lista em ordem de prioridade e
 * tenta o próximo caso o atual dê 429 / 5xx / timeout.
 *
 * Todos os provedores aqui expõem endpoints *OpenAI-compatible* de
 * `chat/completions`, exceto onde `adapt*` é fornecido.
 * Isso mantém o Router simples: ele só precisa falar "OpenAI".
 *
 * IMPORTANTE: as chaves ficam apenas no `.env` (server-side). Nunca
 * passe essas env vars com prefixo NEXT_PUBLIC_.
 */

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ProviderDefinition {
  /** identificador curto, usado como chave em tb_ia_provedor_status.ds_provedor */
  id: string;
  /** rótulo legível para logs e UI */
  label: string;
  /** nome da variável de ambiente que guarda a chave */
  envKey: string;
  /** URL completa do endpoint de chat completions */
  endpoint: string;
  /** modelo padrão — pode ser sobrescrito via opts do router */
  defaultModel: string;
  /** prioridade; menor = tentado primeiro */
  priority: number;
  /** timeout máximo por chamada (ms) */
  timeoutMs: number;
  /** monta o header de autenticação; default = Bearer <key> */
  buildHeaders?: (apiKey: string) => Record<string, string>;
  /** transforma o payload padrão (OpenAI-style) no formato do provedor, se diferir */
  adaptRequest?: (payload: OpenAIChatPayload) => unknown;
  /** extrai a string de resposta final do JSON devolvido pelo provedor */
  extractContent?: (raw: unknown) => { content: string; model?: string; usage?: UsageInfo };
}

export interface OpenAIChatPayload {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: false;
}

export interface UsageInfo {
  prompt_tokens?: number;
  completion_tokens?: number;
}

/* ------------------------------------------------------------------ */
/*  Extractor padrão (OpenAI schema)                                  */
/* ------------------------------------------------------------------ */
const defaultExtract: ProviderDefinition['extractContent'] = (raw: any) => ({
  content: raw?.choices?.[0]?.message?.content ?? '',
  model: raw?.model,
  usage: {
    prompt_tokens: raw?.usage?.prompt_tokens,
    completion_tokens: raw?.usage?.completion_tokens,
  },
});

/* ------------------------------------------------------------------ */
/*  Lista de provedores                                               */
/*  Ordem de prioridade (2026-Q2, avaliação empírica free-tier):      */
/*    1. Groq      — latência absurdamente baixa                      */
/*    2. DeepSeek  — free-tier generoso e estável                     */
/*    3. Z.AI      — GLM-4.5 é bom substituto                         */
/*    4. OpenAI    — alta qualidade mas cota pequena                  */
/*    5. MiniMax   — fallback de qualidade média                      */
/*    6. Ollama    — último recurso (self-host ou turbo cloud)        */
/* ------------------------------------------------------------------ */
export const PROVIDERS: ProviderDefinition[] = [
  {
    id: 'groq',
    label: 'Groq (Llama 3.3 70B)',
    envKey: 'GROQ_API_KEY',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    defaultModel: 'llama-3.3-70b-versatile',
    priority: 1,
    timeoutMs: 25_000,
    extractContent: defaultExtract,
  },
  {
    id: 'deepseek',
    label: 'DeepSeek Chat',
    envKey: 'DEEPSEEK_API_KEY',
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    defaultModel: 'deepseek-chat',
    priority: 2,
    timeoutMs: 30_000,
    extractContent: defaultExtract,
  },
  {
    id: 'zai',
    label: 'Z.AI GLM-4.5',
    envKey: 'ZAI_API_KEY',
    endpoint: 'https://api.z.ai/api/paas/v4/chat/completions',
    defaultModel: 'glm-4.5-flash',
    priority: 3,
    timeoutMs: 30_000,
    extractContent: defaultExtract,
  },
  {
    id: 'openai',
    label: 'OpenAI GPT-4o-mini',
    envKey: 'OPENAI_API_KEY',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    defaultModel: 'gpt-4o-mini',
    priority: 4,
    timeoutMs: 30_000,
    extractContent: defaultExtract,
  },
  {
    id: 'minimax',
    label: 'MiniMax abab6.5-chat',
    envKey: 'MINIMAX_API_KEY',
    endpoint: 'https://api.minimaxi.chat/v1/text/chatcompletion_v2',
    defaultModel: 'abab6.5s-chat',
    priority: 5,
    timeoutMs: 30_000,
    extractContent: defaultExtract,
  },
  {
    id: 'ollama',
    label: 'Ollama (llama3.1)',
    envKey: 'OLLAMA_API_KEY',
    endpoint: process.env.OLLAMA_BASE_URL
      ? `${process.env.OLLAMA_BASE_URL.replace(/\/$/, '')}/v1/chat/completions`
      : 'https://ollama.com/api/chat',
    defaultModel: 'llama3.1:8b',
    priority: 6,
    timeoutMs: 45_000,
    extractContent: defaultExtract,
  },
];

/**
 * Devolve os provedores em ordem de prioridade que possuem chave
 * configurada no processo. Se nenhuma chave estiver definida, o array
 * volta vazio — o Router lança erro explícito nesse caso.
 */
export function getConfiguredProviders(): ProviderDefinition[] {
  return PROVIDERS
    .filter((p) => !!process.env[p.envKey])
    .sort((a, b) => a.priority - b.priority);
}

/** Lê a chave do provedor a partir do `.env` (sempre server-side). */
export function getApiKey(provider: ProviderDefinition): string {
  const key = process.env[provider.envKey];
  if (!key) {
    throw new Error(`[AI] chave ${provider.envKey} não configurada no .env`);
  }
  return key;
}

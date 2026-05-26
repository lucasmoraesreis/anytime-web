/**
 * @fileOverview  Singleton do cliente Resend.
 *
 *  Uso:
 *      import { sendEmail } from '@/lib/email/resend';
 *      await sendEmail({ to, subject, html });
 *
 *  Nunca expõe a chave — ela só sai do process.env aqui.
 *  Em dev/test sem RESEND_API_KEY, faz "dry-run" e só loga o e-mail.
 */

import { Resend } from 'resend';

let cached: Resend | null = null;

function getClient(): Resend | null {
  if (cached) return cached;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  cached = new Resend(key);
  return cached;
}

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  /** sobrescreve o remetente default (RESEND_FROM_EMAIL) */
  from?: string;
  /** anexos e reply-to podem ser adicionados depois conforme necessidade */
  replyTo?: string;
}

export interface SendEmailResult {
  ok: boolean;
  id?: string;
  error?: string;
  /** true se rodou em dry-run (sem chave configurada) */
  dryRun?: boolean;
}

const DEFAULT_FROM = 'Anytime <onboarding@resend.dev>';

/**
 * Envia um e-mail via Resend.
 * Nunca lança — sempre devolve `{ ok, error? }` para o chamador decidir.
 */
export async function sendEmail(params: SendEmailParams): Promise<SendEmailResult> {
  const client = getClient();
  const from = params.from || process.env.RESEND_FROM_EMAIL || DEFAULT_FROM;

  if (!client) {
    // Dry-run em ambiente sem chave (dev local, testes). Não falha o fluxo.
    console.log('[email:dry-run]', {
      to: params.to,
      subject: params.subject,
      preview: params.html.slice(0, 120),
    });
    return { ok: true, dryRun: true };
  }

  try {
    const res = await client.emails.send({
      from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
      replyTo: params.replyTo,
    });

    if (res.error) {
      console.error('[email] Resend retornou erro:', res.error);
      return { ok: false, error: res.error.message };
    }
    return { ok: true, id: res.data?.id };
  } catch (err: any) {
    console.error('[email] falha no envio:', err);
    return { ok: false, error: err?.message ?? 'erro desconhecido' };
  }
}

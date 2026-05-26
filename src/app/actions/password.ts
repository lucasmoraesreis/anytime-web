'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import crypto from 'crypto'
import { ensureAuthenticated } from "@/lib/auth-guards";
import { sendEmail } from "@/lib/email/resend";
import {
  renderPasswordResetEmail,
  renderPasswordChangedEmail,
  renderWelcomeUserEmail,
} from "@/lib/email/templates";

const RESET_EXPIRY_MINUTES = 15;

/** Validates password strength. Returns an error string or null if valid. */
function validatePasswordStrength(senha: string): string | null {
  if (senha.length < 8) return 'A senha deve ter no mínimo 8 caracteres.';
  if (!/[A-Z]/.test(senha)) return 'A senha deve conter ao menos uma letra maiúscula.';
  if (!/[0-9]/.test(senha)) return 'A senha deve conter ao menos um número.';
  return null;
}

/** Change the logged-in user's own password (requires old password). */
export async function changePassword(formData: FormData) {
  const session = await ensureAuthenticated();
  const userId = session.userParams.id as number;
  const senhaAntiga = formData.get('senha_antiga') as string;
  const senhaNova = formData.get('senha_nova') as string;

  if (!senhaAntiga || !senhaNova) {
    return { success: false, error: 'Preencha todos os campos.' };
  }

  const strengthError = validatePasswordStrength(senhaNova);
  if (strengthError) return { success: false, error: strengthError };

  try {
    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: userId },
      include: { pessoa: true },
    });

    if (!user) return { success: false, error: 'Usuário não encontrado.' };

    const oldHash = crypto.createHash('md5').update(senhaAntiga).digest('hex');
    if (user.ds_senha !== oldHash) {
      return { success: false, error: 'Senha atual incorreta.' };
    }

    const newHash = crypto.createHash('md5').update(senhaNova).digest('hex');
    await prisma.tb_usuario.update({
      where: { co_seq_usuario: userId },
      data: { ds_senha: newHash },
    });

    // Notify user via email (non-blocking)
    if (user.pessoa?.ds_email) {
      const { subject, html, text } = renderPasswordChangedEmail({
        userName: user.ds_login,
        changedAt: new Date(),
      });
      sendEmail({ to: user.pessoa.ds_email, subject, html, text }).catch(console.error);
    }

    return serializePrisma({ success: true });
  } catch (e: any) {
    console.error('changePassword error:', e);
    return { success: false, error: e.message };
  }
}

/** Step 1 of forgot-password: generate a 6-digit code and send to user email. */
export async function requestPasswordReset(login: string) {
  if (!login?.trim()) return { success: false, error: 'Informe o identificador de acesso.' };

  try {
    const user = await prisma.tb_usuario.findUnique({
      where: { ds_login: login.trim() },
      include: { pessoa: true },
    });

    // Always return success to prevent user enumeration
    if (!user || !user.pessoa?.ds_email || user.st_ativo !== 'S') {
      return { success: true };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = new Date(Date.now() + RESET_EXPIRY_MINUTES * 60 * 1000);

    await prisma.tb_usuario.update({
      where: { co_seq_usuario: user.co_seq_usuario },
      data: {
        ds_reset_code: code,
        dt_reset_expiry: expiry,
      },
    });

    const { subject, html, text } = renderPasswordResetEmail({
      userName: user.ds_login,
      resetCode: code,
      expiresInMinutes: RESET_EXPIRY_MINUTES,
    });

    await sendEmail({ to: user.pessoa.ds_email, subject, html, text });

    return { success: true };
  } catch (e: any) {
    console.error('requestPasswordReset error:', e);
    return { success: false, error: 'Erro ao processar a solicitação.' };
  }
}

/** Step 2 of forgot-password: validate code and set new password. */
export async function resetPasswordWithCode(
  login: string,
  code: string,
  novaSenha: string
) {
  if (!login || !code || !novaSenha) {
    return { success: false, error: 'Todos os campos são obrigatórios.' };
  }

  const strengthError = validatePasswordStrength(novaSenha);
  if (strengthError) return { success: false, error: strengthError };

  try {
    const user = await prisma.tb_usuario.findUnique({
      where: { ds_login: login.trim() },
    });

    if (!user || !user.ds_reset_code || !user.dt_reset_expiry) {
      return { success: false, error: 'Código inválido ou expirado.' };
    }

    if (user.ds_reset_code !== code.trim()) {
      return { success: false, error: 'Código incorreto.' };
    }

    if (new Date() > new Date(user.dt_reset_expiry)) {
      return { success: false, error: 'Código expirado. Solicite um novo.' };
    }

    const newHash = crypto.createHash('md5').update(novaSenha).digest('hex');
    await prisma.tb_usuario.update({
      where: { co_seq_usuario: user.co_seq_usuario },
      data: {
        ds_senha: newHash,
        ds_reset_code: null,
        dt_reset_expiry: null,
      },
    });

    return { success: true };
  } catch (e: any) {
    console.error('resetPasswordWithCode error:', e);
    return { success: false, error: 'Erro ao redefinir a senha.' };
  }
}

/** Get the login name of the current user (for read-only display). */
export async function getMyLogin() {
  const session = await ensureAuthenticated();

  try {
    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: session.userParams.id as number },
      select: { ds_login: true },
    });

    return serializePrisma({ success: true, login: user?.ds_login ?? '' });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

/**
 * Called after createUsuario to send a welcome e-mail with temp credentials.
 * @internal — called only from usuario.actions.ts, not exposed as a route.
 */
export async function sendWelcomeEmail(params: {
  email: string;
  login: string;
  nomeCompleto: string;
  tempPassword: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:9002';
  const { subject, html, text } = renderWelcomeUserEmail({
    userName: params.nomeCompleto,
    login: params.login,
    tempPassword: params.tempPassword,
    appUrl,
  });
  return sendEmail({ to: params.email, subject, html, text });
}

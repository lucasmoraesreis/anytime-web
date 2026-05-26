'use server';

import prisma from '@/lib/prisma';
import { ensureAuthenticated, ensureAdmin } from '@/lib/auth-guards';
import { sendEmail } from '@/lib/email/resend';

export async function getMarketingTargets() {
  await ensureAuthenticated();
  
  const pjs = await prisma.tb_pessoa_juridica.findMany({
    where: { NOT: { usuarios: { none: {} } } }, // Tem que ter usuario pra ter email possivel? O email no nosso schema fica em tb_pessoa.
    select: {
      co_seq_pessoa_juridica: true,
      no_razao_social: true,
      usuarios: {
        include: { usuario: { include: { pessoa: true } } }
      }
    }
  });

  const funcionarios = await prisma.tb_funcionario.findMany({
    where: { st_ativo: 'S' },
    include: { pessoa: true }
  });

  const targets = [];

  // Mapear PJs
  for (const pj of pjs) {
    const userEm = pj.usuarios?.[0]?.usuario?.pessoa?.ds_email;
    if (userEm) {
      targets.push({
        id: `PJ_${pj.co_seq_pessoa_juridica}`,
        label: `[Cliente] ${pj.no_razao_social}`,
        email: userEm,
        type: 'client' as const
      });
    }
  }

  // Mapear Funcionários
  for (const func of funcionarios) {
    const fnEm = func.pessoa?.ds_email;
    if (fnEm) {
      targets.push({
        id: `FUNC_${func.co_seq_funcionario}`,
        label: `[Colaborador] ${func.pessoa.no_pessoa}`,
        email: fnEm,
        type: 'tech' as const
      });
    }
  }

  return targets;
}

export async function sendMarketingEmail(formData: FormData) {
  try {
    await ensureAdmin();

    const subject = formData.get('subject') as string;
    const body = formData.get('body') as string; // Expects HTML
    const targetIds = formData.getAll('targets') as string[]; // e.g. ["PJ_1", "FUNC_3"]

    if (!subject || !body || targetIds.length === 0) {
      throw new Error("Preencha o assunto, o conteúdo do e-mail e selecione os destinatários.");
    }

    const allTargets = await getMarketingTargets();
    const emailsToSend = allTargets
      .filter(t => targetIds.includes(t.id) && t.email)
      .map(t => t.email);

    if (emailsToSend.length === 0) {
      throw new Error("Nenhum destinatário válido com e-mail encontrado.");
    }

    let sucessos = 0;
    
    // O Resend permite Bulk sending, mas para não complicar, mandamos via array promises
    // Limitando simultâneas se fosse gigante seria o ideal, mas let's use Promise.allSettled
    const results = await Promise.allSettled(
      emailsToSend.map(email => sendEmail({
        to: email,
        subject: subject,
        html: `
          <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 8px; overflow: hidden;">
            <div style="background-color: #f7f9fa; padding: 20px; text-align: center; border-bottom: 3px solid #10b981;">
              <h2 style="margin: 0; color: #111;">Anytime Software</h2>
            </div>
            <div style="padding: 30px;">
              ${body}
            </div>
            <div style="background-color: #f7f9fa; padding: 15px; text-align: center; font-size: 12px; color: #888;">
              Esta é uma mensagem automática da plataforma Anytime.
            </div>
          </div>
        `
      }))
    );

    sucessos = results.filter(r => r.status === 'fulfilled' && (r.value as any)?.ok).length;
    const erros = results.map(r => r.status === 'fulfilled' ? (r.value as any).error : (r as any).reason).filter(Boolean);

    if (sucessos === 0 && erros.length > 0) {
      throw new Error(`A Resend bloqueou o envio: ${erros[0]}`);
    }

    if (erros.length > 0) {
      return {
        success: false,
        error: `Enviado apenas para ${sucessos}/${emailsToSend.length}. Motivo do bloqueio nos demais: ${erros[0]}. (Nota: Contas gratuitas do Resend só enviam para o seu PRÓPRIO e-mail. Você precisa registrar um domínio no site deles para enviar para os outros).`
      };
    }

    return { 
      success: true, 
      message: `Mala direta enviada para todos! Sucesso: ${sucessos}/${emailsToSend.length}` 
    };

  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

/**
 * @fileOverview  Dispatchers de notificações — a camada que o resto do
 *  app chama. O resto NÃO precisa conhecer Resend nem templates.
 *
 *  Exemplo:
 *      import { notifyTicketUpdate } from '@/lib/email/notifications';
 *      await notifyTicketUpdate({ osId: 42, kind: 'intervention_added', summary: '...' });
 */

import prisma from '@/lib/prisma';
import { sendEmail } from './resend';
import {
  renderStoppedOsEmail,
  renderTicketUpdateEmail,
  type TicketUpdateTemplateParams,
} from './templates';

/** Base URL usada nos CTAs dos e-mails. Prefira NEXT_PUBLIC_APP_URL em produção. */
function appBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.APP_URL ??
    'http://localhost:9002'
  ).replace(/\/$/, '');
}

function osUrl(osId: number): string {
  return `${appBaseUrl()}/chamados/${osId}`;
}

/* ------------------------------------------------------------------ */
/*  Extrai um e-mail do cliente da O.S. (PF ou PJ).                   */
/* ------------------------------------------------------------------ */

async function resolveClientEmail(os: {
  co_cliente: number | null;
  co_cliente_pf: number | null;
}): Promise<{ email: string | null; name: string }> {
  if (os.co_cliente_pf) {
    const pf = await prisma.tb_pessoa.findUnique({
      where: { co_seq_pessoa: os.co_cliente_pf },
      select: { ds_email: true, no_pessoa: true },
    });
    return { email: pf?.ds_email ?? null, name: pf?.no_pessoa ?? 'Cliente' };
  }
  if (os.co_cliente) {
    // A razão social é o nome oficial; contato de e-mail pode vir de
    // rl_usuario_pessoa_juridica → tb_usuario → tb_pessoa, mas nesse schema
    // o e-mail fica em tb_pessoa. Usamos o primeiro usuário vinculado à PJ.
    const pj = await prisma.tb_pessoa_juridica.findUnique({
      where: { co_seq_pessoa_juridica: os.co_cliente },
      select: {
        no_razao_social: true,
        no_fantasia: true,
        usuarios: {
          take: 1,
          include: { usuario: { include: { pessoa: { select: { ds_email: true } } } } },
        },
      },
    });
    const email = pj?.usuarios?.[0]?.usuario?.pessoa?.ds_email ?? null;
    return { email, name: pj?.no_fantasia || pj?.no_razao_social || 'Cliente' };
  }
  return { email: null, name: 'Cliente' };
}

async function resolveTechnicianEmail(technicianId: number): Promise<{ email: string | null; name: string }> {
  const tec = await prisma.tb_funcionario.findUnique({
    where: { co_seq_funcionario: technicianId },
    select: { pessoa: { select: { ds_email: true, no_pessoa: true } } },
  });
  return {
    email: tec?.pessoa?.ds_email ?? null,
    name: tec?.pessoa?.no_pessoa ?? 'Técnico',
  };
}

/* ================================================================== */
/*  Dispatcher 1 — Alerta de O.S. parada                              */
/* ================================================================== */

export interface StoppedOsAlertInput {
  osId: number;
  daysStopped: number;
}

export async function notifyStoppedOs({ osId, daysStopped }: StoppedOsAlertInput) {
  const os = await prisma.tb_ordem_servico.findUnique({
    where: { co_seq_ordem_servico: osId },
    select: {
      nu_chamado: true,
      dt_inicio: true,
      ds_problema: true,
      co_tecnico_responsavel: true,
      co_cliente: true,
      co_cliente_pf: true,
    },
  });

  if (!os) return { ok: false, reason: 'os_not_found' as const };
  if (!os.co_tecnico_responsavel) return { ok: false, reason: 'no_technician' as const };

  const [tec, client] = await Promise.all([
    resolveTechnicianEmail(os.co_tecnico_responsavel),
    resolveClientEmail({ co_cliente: os.co_cliente, co_cliente_pf: os.co_cliente_pf }),
  ]);

  if (!tec.email) return { ok: false, reason: 'no_technician_email' as const };

  const tpl = renderStoppedOsEmail({
    technicianName: tec.name,
    osNumber: os.nu_chamado,
    clientName: client.name,
    openedAt: os.dt_inicio,
    daysStopped,
    problem: os.ds_problema ?? '',
    osUrl: osUrl(osId),
  });

  return sendEmail({ to: tec.email, ...tpl });
}

/* ================================================================== */
/*  Dispatcher 2 — Movimentação de ticket (notifica o cliente)        */
/* ================================================================== */

export interface TicketUpdateInput {
  osId: number;
  kind: TicketUpdateTemplateParams['updateKind'];
  summary: string;
  /** Nome da pessoa que gerou a movimentação (opcional) */
  actorName?: string;
}

export async function notifyTicketUpdate({ osId, kind, summary, actorName }: TicketUpdateInput) {
  const os = await prisma.tb_ordem_servico.findUnique({
    where: { co_seq_ordem_servico: osId },
    select: {
      nu_chamado: true,
      co_cliente: true,
      co_cliente_pf: true,
    },
  });

  if (!os) return { ok: false, reason: 'os_not_found' as const };

  const client = await resolveClientEmail({
    co_cliente: os.co_cliente,
    co_cliente_pf: os.co_cliente_pf,
  });

  if (!client.email) return { ok: false, reason: 'no_client_email' as const };

  const tpl = renderTicketUpdateEmail({
    clientName: client.name,
    osNumber: os.nu_chamado,
    updateKind: kind,
    summary,
    actorName,
    occurredAt: new Date(),
    osUrl: osUrl(osId),
  });

  return sendEmail({ to: client.email, ...tpl });
}

/* ================================================================== */
/*  Dispatcher 3 — Movimentação de ticket (notifica a ADM)            */
/* ================================================================== */

export async function notifyAdminTicketUpdate(input: TicketUpdateInput) {
  const os = await prisma.tb_ordem_servico.findUnique({
    where: { co_seq_ordem_servico: input.osId },
    select: { nu_chamado: true },
  });

  if (!os) return { ok: false, reason: 'os_not_found' as const };

  const admins = await prisma.tb_funcionario.findMany({
    where: {
      st_ativo: 'S',
      OR: [ { co_tipo_funcionario: 1 }, { tp_funcionario: 'A' }, { tp_funcionario: 'ADMIN' } ]
    },
    include: { pessoa: { select: { ds_email: true, no_pessoa: true } } }
  });

  const emailsSent = [];

  for (const admin of admins) {
    if (admin.pessoa?.ds_email) {
      const tpl = renderTicketUpdateEmail({
        clientName: `Admin (${admin.pessoa.no_pessoa})`,
        osNumber: os.nu_chamado,
        updateKind: input.kind,
        summary: input.summary,
        actorName: input.actorName,
        occurredAt: new Date(),
        osUrl: osUrl(input.osId),
      });
      // Apenas forçando um dispatch background asíncrono seguro
      sendEmail({ to: admin.pessoa.ds_email, ...tpl }).then(() => 
        emailsSent.push(admin.pessoa!.ds_email)
      ).catch(console.error);
    }
  }

  return { ok: true, emailsDispatched: admins.length };
}

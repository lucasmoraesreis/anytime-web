/**
 * @fileOverview  Templates HTML para e-mails.
 *
 *  Todos os estilos são INLINE (requisito para compatibilidade com
 *  Gmail, Outlook e clientes mobile — eles strippam <style> tags em
 *  muitos casos). Layout é tabular (cross-client compatible).
 */

/* ------------------------------------------------------------------ */
/*  Layout base                                                       */
/* ------------------------------------------------------------------ */

interface LayoutParams {
  heading: string;
  previewText: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  accent?: string; // hex color
}

function layout(p: LayoutParams): string {
  const accent = p.accent || '#4f46e5'; // indigo-600
  const cta =
    p.ctaLabel && p.ctaUrl
      ? `
        <tr>
          <td style="padding: 24px 32px 8px 32px;">
            <a href="${escapeAttr(p.ctaUrl)}"
               style="display:inline-block; background:${accent}; color:#ffffff; text-decoration:none;
                      padding:14px 28px; border-radius:8px; font-weight:600; font-size:14px;
                      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;">
              ${escapeHtml(p.ctaLabel)}
            </a>
          </td>
        </tr>`
      : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(p.heading)}</title>
</head>
<body style="margin:0; padding:0; background:#f3f4f6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;">
<div style="display:none; max-height:0; overflow:hidden; color:transparent;">${escapeHtml(p.previewText)}</div>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background:#f3f4f6; padding: 32px 16px;">
  <tr>
    <td align="center">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600"
             style="max-width:600px; background:#ffffff; border-radius:12px; overflow:hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.06);">
        <!-- Header com accent bar -->
        <tr>
          <td style="background:${accent}; height:4px; font-size:0; line-height:0;">&nbsp;</td>
        </tr>
        <tr>
          <td style="padding: 32px 32px 16px 32px;">
            <div style="font-size:13px; color:#6b7280; text-transform:uppercase; letter-spacing:1px; font-weight:600;">
              Anytime · Sistema de Gestão
            </div>
            <h1 style="margin: 12px 0 0 0; font-size:22px; color:#111827; font-weight:700; line-height:1.3;">
              ${escapeHtml(p.heading)}
            </h1>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding: 8px 32px 24px 32px; color:#374151; font-size:15px; line-height:1.6;">
            ${p.bodyHtml}
          </td>
        </tr>

        ${cta}

        <!-- Footer -->
        <tr>
          <td style="padding: 32px; border-top:1px solid #e5e7eb; color:#9ca3af; font-size:12px; line-height:1.5;">
            Este é um e-mail automático — por favor não responda.<br>
            Anytime · Gestão de Ordens de Serviço.
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

/* ------------------------------------------------------------------ */
/*  Helpers de escape                                                 */
/* ------------------------------------------------------------------ */

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(s: string): string {
  return escapeHtml(s);
}

function formatDate(d: Date | null | undefined): string {
  if (!d) return '—';
  return new Date(d).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ================================================================== */
/*  Template 1 — Alerta de O.S. parada (para o técnico responsável)   */
/* ================================================================== */

export interface StoppedOsTemplateParams {
  technicianName: string;
  osNumber: string;
  clientName: string;
  openedAt: Date | null;
  daysStopped: number;
  problem: string;
  osUrl: string;
}

export function renderStoppedOsEmail(p: StoppedOsTemplateParams) {
  const subject = `[Anytime] O.S. ${p.osNumber} sem movimentação há ${p.daysStopped} dia(s)`;

  const body = `
    <p>Olá, <strong>${escapeHtml(p.technicianName)}</strong>.</p>
    <p>Esta é uma notificação automática: a O.S. <strong>#${escapeHtml(p.osNumber)}</strong>
       está sob sua responsabilidade e não registra movimentação há
       <strong style="color:#dc2626;">${p.daysStopped} dia(s)</strong>.</p>

    <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%"
           style="margin-top:20px; background:#f9fafb; border-radius:8px; overflow:hidden;">
      <tr>
        <td style="padding:14px 18px; border-bottom:1px solid #e5e7eb; width:40%; color:#6b7280; font-size:13px;">Cliente</td>
        <td style="padding:14px 18px; border-bottom:1px solid #e5e7eb; color:#111827; font-size:14px; font-weight:500;">${escapeHtml(p.clientName)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px; border-bottom:1px solid #e5e7eb; color:#6b7280; font-size:13px;">Aberta em</td>
        <td style="padding:14px 18px; border-bottom:1px solid #e5e7eb; color:#111827; font-size:14px;">${escapeHtml(formatDate(p.openedAt))}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px; color:#6b7280; font-size:13px; vertical-align:top;">Problema</td>
        <td style="padding:14px 18px; color:#111827; font-size:14px;">${escapeHtml(p.problem || '—')}</td>
      </tr>
    </table>

    <p style="margin-top:20px;">Por favor, registre uma intervenção ou atualize o status assim que possível.</p>
  `;

  return {
    subject,
    html: layout({
      heading: `O.S. #${p.osNumber} precisa da sua atenção`,
      previewText: `${p.daysStopped} dia(s) sem movimentação — cliente ${p.clientName}.`,
      bodyHtml: body,
      ctaLabel: 'Abrir O.S. no Anytime',
      ctaUrl: p.osUrl,
      accent: '#dc2626', // red-600 para indicar urgência
    }),
    text:
      `Olá, ${p.technicianName}.\n\n` +
      `A O.S. #${p.osNumber} (cliente: ${p.clientName}) está sem movimentação há ${p.daysStopped} dia(s).\n` +
      `Aberta em: ${formatDate(p.openedAt)}\n` +
      `Problema: ${p.problem}\n\n` +
      `Acesse: ${p.osUrl}`,
  };
}

/* ================================================================== */
/*  Template 2 — Movimentação de ticket (para o cliente)              */
/* ================================================================== */

export interface TicketUpdateTemplateParams {
  clientName: string;
  osNumber: string;
  updateKind:
    | 'created'
    | 'assigned'
    | 'intervention_added'
    | 'comment_added'
    | 'resolved'
    | 'reopened';
  summary: string;
  /** Nome do técnico que fez a movimentação, se aplicável */
  actorName?: string;
  occurredAt: Date;
  osUrl: string;
}

const KIND_LABEL: Record<TicketUpdateTemplateParams['updateKind'], { title: string; accent: string }> = {
  created:            { title: 'Chamado aberto',            accent: '#2563eb' }, // blue-600
  assigned:           { title: 'Técnico designado',          accent: '#7c3aed' }, // violet-600
  intervention_added: { title: 'Intervenção registrada',     accent: '#4f46e5' }, // indigo-600
  comment_added:      { title: 'Nova mensagem no chamado',   accent: '#0891b2' }, // cyan-600
  resolved:           { title: 'Chamado concluído',          accent: '#16a34a' }, // green-600
  reopened:           { title: 'Chamado reaberto',           accent: '#ea580c' }, // orange-600
};

export function renderTicketUpdateEmail(p: TicketUpdateTemplateParams) {
  const meta = KIND_LABEL[p.updateKind];
  const subject = `[Anytime] O.S. ${p.osNumber}: ${meta.title.toLowerCase()}`;

  const actorLine = p.actorName
    ? `<p style="margin:0 0 16px 0; color:#6b7280; font-size:13px;">Atualização feita por <strong style="color:#374151;">${escapeHtml(p.actorName)}</strong> em ${escapeHtml(formatDate(p.occurredAt))}.</p>`
    : `<p style="margin:0 0 16px 0; color:#6b7280; font-size:13px;">Registrado em ${escapeHtml(formatDate(p.occurredAt))}.</p>`;

  const body = `
    <p>Olá, <strong>${escapeHtml(p.clientName)}</strong>.</p>
    <p>Houve uma atualização na sua ordem de serviço <strong>#${escapeHtml(p.osNumber)}</strong>:</p>

    <div style="margin-top:18px; padding:18px 20px; border-left:4px solid ${meta.accent};
                background:#f9fafb; border-radius:0 8px 8px 0;">
      <div style="font-size:13px; font-weight:600; color:${meta.accent}; text-transform:uppercase; letter-spacing:0.5px;">
        ${escapeHtml(meta.title)}
      </div>
      <p style="margin:8px 0 0 0; color:#111827; font-size:15px; line-height:1.5;">
        ${escapeHtml(p.summary)}
      </p>
    </div>

    <div style="margin-top:18px;">${actorLine}</div>

    <p style="margin-top:16px;">Você pode acompanhar os detalhes completos clicando no botão abaixo.</p>
  `;

  return {
    subject,
    html: layout({
      heading: meta.title,
      previewText: p.summary.slice(0, 120),
      bodyHtml: body,
      ctaLabel: 'Ver chamado',
      ctaUrl: p.osUrl,
      accent: meta.accent,
    }),
    text:
      `Olá, ${p.clientName}.\n\n` +
      `${meta.title} — O.S. #${p.osNumber}\n` +
      `${p.summary}\n\n` +
      (p.actorName ? `Por: ${p.actorName}\n` : '') +
      `Em: ${formatDate(p.occurredAt)}\n\n` +
      `Acesse: ${p.osUrl}`,
  };
}

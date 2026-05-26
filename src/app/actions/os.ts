'use server'

import prisma from '@/lib/prisma'
import { getSession } from '@/lib/session';
import { serializePrisma } from '@/lib/serialize';
import { ensureAuthenticated, ensureAdmin } from '@/lib/auth-guards';
import { notifyTicketUpdate, notifyAdminTicketUpdate } from '@/lib/email/notifications';

/** Dispara e-mail sem bloquear a action principal. */
async function safeNotify(params: Parameters<typeof notifyTicketUpdate>[0]) {
  try {
    await notifyTicketUpdate(params);
  } catch (err) {
    console.warn('[notify] falha ao enviar e-mail:', err);
  }
}

async function safeNotifyAdmin(params: Parameters<typeof notifyAdminTicketUpdate>[0]) {
  try {
    await notifyAdminTicketUpdate(params);
  } catch (err) {
    console.warn('[notifyAdmin] falha ao enviar e-mail admin:', err);
  }
}

export async function getServiceOrders(mode: 'open' | 'closed' | 'delete') {
  try {
    const session = await ensureAuthenticated();

    const resolvido = mode === 'closed' ? 'S' : 'N';
    const whereClause: any = { st_resolvido: resolvido, NOT: { st_resolvido: 'X' } };
    
    // Filtro Refinado: 'Aberto' só mostra se não houver NENHUMA intervenção
    if (mode === 'open') {
      whereClause.intervencoes = { none: {} };
    }

    if (!session.userParams?.isAdmin && session.userParams?.techId) {
      whereClause.OR = [
        { co_tecnico_responsavel: session.userParams.techId },
        { tecnicos_adicionais: { some: { co_funcionario: session.userParams.techId } } }
      ];
    }

    const rawOrders = await prisma.tb_ordem_servico.findMany({
      where: whereClause,
      take: 200,
      include: {
        cliente: true,
        cliente_pf: true,
        tecnico: {
          include: { pessoa: true }
        },
        tipo: true,
        tecnicos_adicionais: {
          include: { funcionario: { include: { pessoa: true } } }
        },
      },
      orderBy: { dt_inicio: 'desc' }
    });

    const result = rawOrders.map(o => ({
      ...o,
      id: o.co_seq_ordem_servico,
      co_seq_ordem_servico: o.co_seq_ordem_servico,
      nu_chamado: o.nu_chamado,
      st_resolvido: o.st_resolvido,
      dt_inicio: o.dt_inicio ? o.dt_inicio.toISOString().split('T')[0] : '---',
      ds_problema: o.ds_problema,
      ds_sugestao: o.ds_sugestao,
      no_razao_social: o.cliente?.no_razao_social || o.cliente?.no_fantasia || (o as any).cliente_pf?.no_pessoa || 'Desconhecido',
      no_pessoa_tecnico: o.tecnico?.pessoa?.no_pessoa || 'Não atribuído',
      ds_tipo_servico: o.tipo?.ds_tipo_servico || 'Assistência Técnica',
      tp_ordem: o.tp_ordem,
    }));

    return serializePrisma(result);
  } catch (error) {
    console.error("Erro ao buscar OS:", error);
    return [];
  }
}

export async function getServiceOrdersPreenchidas() {
  try {
    const session = await ensureAuthenticated();

    const whereClause: any = {
      st_resolvido: { not: 'X' },
      intervencoes: { some: {} },
    };

    if (!session.userParams?.isAdmin && session.userParams?.techId) {
      whereClause.OR = [
        { co_tecnico_responsavel: session.userParams.techId },
        { tecnicos_adicionais: { some: { co_funcionario: session.userParams.techId } } }
      ];
    }

    const rawOrders = await prisma.tb_ordem_servico.findMany({
      where: whereClause,
      take: 300,
      include: {
        cliente: true,
        cliente_pf: true,
        tecnico: { include: { pessoa: true } },
        tipo: true,
        intervencoes: true,
        tecnicos_adicionais: {
          include: { funcionario: { include: { pessoa: true } } }
        },
      },
      orderBy: { dt_inicio: 'desc' },
    });

    const result = rawOrders.map(o => ({
      ...o,
      id: o.co_seq_ordem_servico,
      co_seq_ordem_servico: o.co_seq_ordem_servico,
      nu_chamado: o.nu_chamado,
      st_resolvido: o.st_resolvido,
      dt_inicio: o.dt_inicio ? o.dt_inicio.toISOString().split('T')[0] : '---',
      ds_problema: o.ds_problema,
      ds_sugestao: o.ds_sugestao,
      no_razao_social: o.cliente?.no_razao_social || o.cliente?.no_fantasia || (o as any).cliente_pf?.no_pessoa || 'Desconhecido',
      no_pessoa_tecnico: o.tecnico?.pessoa?.no_pessoa || 'Não atribuído',
      ds_tipo_servico: o.tipo?.ds_tipo_servico || 'Assistência Técnica',
      tp_ordem: o.tp_ordem,
    }));

    return serializePrisma(result);
  } catch (error) {
    console.error("Erro ao buscar OS preenchidas:", error);
    return [];
  }
}

export async function getServiceOrderById(id: number) {
  try {
    await ensureAuthenticated();
    const os = await prisma.tb_ordem_servico.findUnique({
      where: { co_seq_ordem_servico: id },
      include: {
        cliente: true,
        cliente_pf: true,
        tecnico: { include: { pessoa: true } },
        tipo: true,
        intervencoes: {
          include: {
            funcionario: { include: { pessoa: true } },
            veiculo: true,
          },
          orderBy: { dt_intervencao: 'desc' }
        },
        comentarios: { orderBy: { dt_comentario: 'desc' } },
        tecnicos_adicionais: {
          include: { funcionario: { include: { pessoa: true } } }
        },
      },
    });
    if (!os) return null;
    
    const result = {
      ...os,
      dt_inicio: os.dt_inicio?.toISOString() || null,
      dt_limite_atendimento: os.dt_limite_atendimento?.toISOString() || null,
      intervencoes: os.intervencoes.map(i => ({
        ...i,
        dt_intervencao: i.dt_intervencao.toISOString(),
      })),
      comentarios: os.comentarios.map(c => ({
        ...c,
        dt_comentario: c.dt_comentario.toISOString(),
      })),
    };

    return serializePrisma(result);
  } catch (error) {
    console.error("Erro ao buscar OS por ID:", error);
    return null;
  }
}

export async function updateServiceOrderStatus(id: number, status: string, co_tecnico_responsavel?: number) {
  try {
    await ensureAuthenticated();
    const prev = await prisma.tb_ordem_servico.findUnique({
      where: { co_seq_ordem_servico: id },
      select: { st_resolvido: true },
    });

    await prisma.tb_ordem_servico.update({
      where: { co_seq_ordem_servico: id },
      data: { 
        st_resolvido: status,
        ...(co_tecnico_responsavel && { co_tecnico_responsavel })
      },
    });

    const session = await getSession();
    if (status === 'S' && prev?.st_resolvido !== 'S') {
      safeNotify({
        osId: id,
        kind: 'resolved',
        summary: 'Seu chamado foi concluído pela equipe técnica.',
        actorName: session?.userParams?.nome,
      });
    } else if (status === 'N' && prev?.st_resolvido === 'S') {
      safeNotify({
        osId: id,
        kind: 'reopened',
        summary: 'Seu chamado foi reaberto e será reavaliado.',
        actorName: session?.userParams?.nome,
      });
    }

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateServiceOrderMetaData(osId: number, data: any) {
  try {
    const auth = await ensureAuthenticated();
    if (!auth?.userParams?.isAdmin) return { success: false, error: 'Acesso Negado' };

    await prisma.tb_ordem_servico.update({
      where: { co_seq_ordem_servico: osId },
      data: {
        co_cliente: data.co_cliente,
        co_cliente_pf: data.co_cliente_pf,
        co_tecnico_responsavel: data.co_tecnico_responsavel,
        co_tipo_servico: data.co_tipo_servico,
        ds_problema: data.ds_problema,
        ds_sugestao: data.ds_sugestao,
        dt_limite_atendimento: data.dt_limite_atendimento ? new Date(data.dt_limite_atendimento) : null,
      }
    });

    const session = await getSession();
    safeNotify({
      osId,
      kind: 'comment_added',
      summary: 'Os metadados técnicos desta Ordem de Serviço foram alterados pelo Gestor.',
      actorName: session?.userParams?.nome,
    });

    safeNotifyAdmin({
      osId,
      kind: 'comment_added',
      summary: `A ordem de serviço foi editada manualmente (Usuário: ${session?.userParams?.nome}).`,
      actorName: session?.userParams?.nome,
    });

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function addComment(osId: number, text: string) {
  try {
    await ensureAuthenticated();
    await prisma.tb_comentario.create({
      data: {
        co_ordem_servico: osId,
        ds_comentario: text,
      },
    });

    const session = await getSession();
    safeNotify({
      osId,
      kind: 'comment_added',
      summary: text?.trim() || 'Nova mensagem adicionada ao chamado.',
      actorName: session?.userParams?.nome,
    });

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function addIntervencao(formData: FormData) {
  try {
    await ensureAuthenticated();
    const rawKm = formData.get("nu_deslocamento");
    const nuDeslocamento = rawKm !== null && rawKm !== "" ? parseInt(rawKm as string) : null;
    const coVeiculo = formData.get("co_veiculo") ? parseInt(formData.get("co_veiculo") as string) : null;
    const stRotaAutomatica = formData.get("st_rota_automatica") === "true";

    const dtAtendimento = formData.get("dt_atendimento") as string;
    const dtIntervencao = dtAtendimento ? new Date(dtAtendimento + "T12:00:00") : new Date();
    const osId = parseInt(formData.get("co_ordem_servico") as string);
    const observacao = (formData.get("ds_observacao") as string) || "";
    
    let dsImagemUrl = null;
    const file = formData.get("anexo") as File;
    if (file && file.size > 0) {
      try {
        const { Buffer } = await import('buffer');
        const fs = await import('fs/promises');
        const path = await import('path');
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        // Criar pasta se não existir
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'intervencoes');
        await fs.mkdir(uploadDir, { recursive: true });
        
        // Nome único
        const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        const filepath = path.join(uploadDir, filename);
        await fs.writeFile(filepath, buffer);
        
        dsImagemUrl = `/uploads/intervencoes/${filename}`;
      } catch (err) {
        console.error("Erro ao salvar upload de anexo:", err);
      }
    }

    await (prisma.tb_intervencao as any).create({
      data: {
        co_ordem_servico: osId,
        co_funcionario: parseInt(formData.get("co_funcionario") as string),
        dt_intervencao: dtIntervencao,
        hr_inicio: (formData.get("hr_inicio") as string) || null,
        hr_fim: (formData.get("hr_fim") as string) || null,
        ds_observacao: observacao || null,
        nu_deslocamento: nuDeslocamento,
        co_veiculo: coVeiculo,
        st_concluido: "N",
        st_rota_automatica: stRotaAutomatica,
        ds_imagem: dsImagemUrl,
      },
    });

    const session = await getSession();
    safeNotify({
      osId,
      kind: "intervention_added",
      summary:
        observacao.trim() ||
        "Uma nova intervenção foi registrada no seu chamado e ele foi marcado como Resolvido.",
      actorName: session?.userParams?.nome,
    });
    
    // Auto-resolve: Marca a OS como resolvida ('S') imediatamente
    await prisma.tb_ordem_servico.update({
      where: { co_seq_ordem_servico: osId },
      data: { 
        st_resolvido: "S",
        dt_fechamento: new Date(),
        hr_fechamento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      }
    });

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateIntervencao(formData: FormData) {
  try {
    await ensureAuthenticated();
    const id = parseInt(formData.get("co_seq_intervencao") as string);
    const rawKm = formData.get("nu_deslocamento");
    const nuDeslocamento = rawKm !== null && rawKm !== "" ? parseInt(rawKm as string) : null;
    const coVeiculo = formData.get("co_veiculo") ? parseInt(formData.get("co_veiculo") as string) : null;

    const dtAtendimento = formData.get("dt_atendimento") as string;
    const dtIntervencao = dtAtendimento ? new Date(dtAtendimento + "T12:00:00") : undefined;

    await (prisma.tb_intervencao as any).update({
      where: { co_seq_intervencao: id },
      data: {
        co_funcionario: parseInt(formData.get("co_funcionario") as string),
        ...(dtIntervencao && { dt_intervencao: dtIntervencao }),
        hr_inicio: (formData.get("hr_inicio") as string) || null,
        hr_fim: (formData.get("hr_fim") as string) || null,
        ds_observacao: (formData.get("ds_observacao") as string) || null,
        nu_deslocamento: nuDeslocamento,
        co_veiculo: coVeiculo,
      },
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getFuncionarioVeiculoStatus(coFuncionario: number) {
  try {
    await ensureAuthenticated();
    const func = await (prisma.tb_funcionario as any).findUnique({
      where: { co_seq_funcionario: coFuncionario },
      select: {
        st_veiculo_proprio: true,
        ds_modelo_veiculo_proprio: true,
        nu_consumo_veiculo_proprio: true,
      }
    });
    if (!func) return { possuiVeiculo: false };
    return serializePrisma({
      possuiVeiculo: func.st_veiculo_proprio === 'S',
      modelo: func.ds_modelo_veiculo_proprio,
      consumo: func.nu_consumo_veiculo_proprio,
    });
  } catch (e: any) {
    return { possuiVeiculo: false };
  }
}

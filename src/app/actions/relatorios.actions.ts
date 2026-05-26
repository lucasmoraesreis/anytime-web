'use server';

import prisma from '@/lib/prisma';
import { serializePrisma } from '@/lib/serialize';
import { ensureAdmin } from '@/lib/auth-guards';

// =========================================================================
// UTILITARIOS DE TEMPO
// =========================================================================

function parseTimeToMinutes(time: string | null): number {
  if (!time) return 0;
  const parts = time.split(':');
  return parseInt(parts[0] || '0') * 60 + parseInt(parts[1] || '0');
}

function calcWorkHours(hrInicio: string | null, hrFim: string | null): number {
  if (!hrInicio || !hrFim) return 0;
  const inicio = parseTimeToMinutes(hrInicio);
  const fim = parseTimeToMinutes(hrFim);
  const diff = fim - inicio;
  if (diff <= 0) return 0;
  return Math.round((diff / 60) * 100) / 100;
}

/**
 * REGRA DE NEGOCIO CRITICA - SLA / Tempo de Resposta:
 * O contador de SLA inicia a partir de:
 *   - dt_agendamento (tb_agenda) SE existir, independentemente da dt_inicio
 *   - dt_inicio (abertura central) se não houver agendamento
 */
function getDataReferenciaContador(
  dtAbertura: Date | null,
  dtAgendamento: Date | null
): Date | null {
  if (dtAgendamento) return dtAgendamento;
  if (!dtAbertura) return null;
  return dtAbertura;
}

function calcHoursFromRefToIntervention(
  dtReferencia: Date | null,
  intervDt: Date | null,
  intervHr: string | null
): number {
  if (!dtReferencia || !intervDt) return 0;
  const target = new Date(intervDt);
  const intMin = parseTimeToMinutes(intervHr);
  target.setHours(Math.floor(intMin / 60), intMin % 60, 0, 0);
  const diff = (target.getTime() - dtReferencia.getTime()) / (1000 * 60 * 60);
  return Math.max(0, Math.round(diff * 100) / 100);
}

function calcDiasEmAberto(dtReferencia: Date | null, dtFechamento: Date | null): number {
  if (!dtReferencia) return 0;
  const fim = dtFechamento ?? new Date();
  return Math.max(0, Math.floor((fim.getTime() - dtReferencia.getTime()) / (1000 * 60 * 60 * 24)));
}

function calcResolvidoEm48h(dtReferencia: Date | null, dtFechamento: Date | null): boolean {
  if (!dtReferencia || !dtFechamento) return false;
  return (dtFechamento.getTime() - dtReferencia.getTime()) / (1000 * 60 * 60) <= 48;
}

// =========================================================================
// WHERE BUILDER
// =========================================================================

function buildWhere(params: { clienteId?: number; dataInicio?: string; dataFim?: string }) {
  const where: any = { st_resolvido: { not: 'X' } };
  if (params.clienteId && params.clienteId > 0) {
    where.co_cliente = params.clienteId;
  }
  if (params.dataInicio || params.dataFim) {
    where.dt_inicio = {};
    if (params.dataInicio) where.dt_inicio.gte = new Date(params.dataInicio + 'T00:00:00.000Z');
    if (params.dataFim)    where.dt_inicio.lte = new Date(params.dataFim + 'T23:59:59.999Z');
  }
  return where;
}

// =========================================================================
// RELATORIO DE VISITAS MENSAIS
// =========================================================================

export async function getRelatorioVisitasMensais(params: {
  clienteId?: number;
  dataInicio?: string;
  dataFim?: string;
}) {
  try {
    await ensureAdmin();
    const where = buildWhere(params);

    const ordens = await prisma.tb_ordem_servico.findMany({
      where,
      orderBy: { dt_inicio: 'asc' },
      include: {
        cliente: true,
        categoria: true,
        tipo: true,
        tbAgendas: {
          orderBy: { dt_agendamento: 'asc' },
          take: 1,
        },
        intervencoes: {
          orderBy: { dt_intervencao: 'asc' },
          include: { funcionario: { include: { pessoa: true } } },
        },
      },
    });

    const chamados = ordens.map((os: typeof ordens[0]) => {
      const dtAgendamento = os.tbAgendas[0]?.dt_agendamento ?? null;
      const dtReferencia = getDataReferenciaContador(os.dt_inicio, dtAgendamento);

      const firstInterv = os.intervencoes[0] ?? null;
      const primeiraResposta = calcHoursFromRefToIntervention(
        dtReferencia,
        firstInterv?.dt_intervencao ?? null,
        firstInterv?.hr_inicio ?? null
      );

      const totalSolucao = os.intervencoes.reduce((sum: number, iv: typeof os.intervencoes[0]) => {
        return sum + calcWorkHours(iv.hr_inicio, iv.hr_fim);
      }, 0);

      const status =
        os.st_resolvido === 'S' ? 'Concluido' :
        os.st_resolvido === 'E' ? 'Em Espera' : 'Pendente';

      const resolvidoEm48h = calcResolvidoEm48h(dtReferencia, os.dt_fechamento);
      const diasEmAberto = calcDiasEmAberto(dtReferencia, os.dt_fechamento);

      return {
        nu_chamado: os.nu_chamado,
        categoria: os.categoria?.ds_categoria_problema ?? '',
        problema: os.ds_problema ?? '',
        status,
        abertura: os.dt_inicio ? os.dt_inicio.toISOString() : null,
        dtAgendamento: dtAgendamento ? dtAgendamento.toISOString() : null,
        dtReferenciaContador: dtReferencia ? dtReferencia.toISOString() : null,
        primeiraResposta: Math.round(primeiraResposta * 100) / 100,
        solucao: Math.round(totalSolucao * 100) / 100,
        resolvidoEm48h,
        diasEmAberto,
        resolvidoNo1Atendimento: os.intervencoes.length <= 1 && status === 'Concluido',
        numIntervencoes: os.intervencoes.length,
        nomeCliente: os.cliente?.no_razao_social ?? '',
      };
    });

    const whereHistorico: any = { st_resolvido: { not: 'X' } };
    if (params.clienteId && params.clienteId > 0) {
      whereHistorico.co_cliente = params.clienteId;
    }

    const todasOrdens = await prisma.tb_ordem_servico.findMany({
      where: whereHistorico,
      select: { dt_inicio: true },
    });

    const historicoMap: Record<string, number> = {};
    for (const row of todasOrdens) {
      if (!row.dt_inicio) continue;
      const key = `${row.dt_inicio.getFullYear()}-${String(row.dt_inicio.getMonth() + 1).padStart(2, '0')}`;
      historicoMap[key] = (historicoMap[key] ?? 0) + 1;
    }

    const hoje = new Date();
    const historico = Array.from({ length: 13 }, (_, i) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth() - 12 + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return { mes: key, quantidade: historicoMap[key] ?? 0 };
    });

    const porCategoria: Record<string, number> = {};
    const porStatus: Record<string, number> = {};
    for (const c of chamados) {
      const cat = c.categoria || 'Sem categoria';
      porCategoria[cat] = (porCategoria[cat] ?? 0) + 1;
      porStatus[c.status] = (porStatus[c.status] ?? 0) + 1;
    }

    const total = chamados.length;
    const concluidos = chamados.filter((c) => c.status === 'Concluido').length;
    const resolvidosEm48h = chamados.filter((c) => c.resolvidoEm48h).length;
    const resolvidosNo1 = chamados.filter((c) => c.resolvidoNo1Atendimento).length;
    const clienteInfo = ordens[0]?.cliente ?? null;

    return serializePrisma({
      success: true,
      chamados,
      historico,
      porCategoria,
      porStatus,
      total,
      concluidos,
      resolvidosEm48h,
      resolvidosNo1,
      clienteInfo,
    });
  } catch (e: any) {
    console.error('[getRelatorioVisitasMensais] Erro:', e);
    return { success: false, error: e.message as string };
  }
}

// =========================================================================
// RELATORIO DE ATENDIMENTOS (DETALHADO)
// =========================================================================

export async function getRelatorioAtendimentos(params: {
  clienteId?: number;
  dataInicio?: string;
  dataFim?: string;
}) {
  try {
    await ensureAdmin();
    const where = buildWhere(params);

    const ordens = await prisma.tb_ordem_servico.findMany({
      where,
      orderBy: { dt_inicio: 'asc' },
      include: {
        cliente: true,
        categoria: true,
        tipo: true,
        tbAgendas: {
          orderBy: { dt_agendamento: 'asc' },
          take: 1,
        },
        intervencoes: {
          orderBy: { dt_intervencao: 'asc' },
          include: { funcionario: { include: { pessoa: true } } },
        },
      },
    });

    const atendimentos = ordens.map((os: typeof ordens[0], idx: number) => {
      const dtAgendamento = os.tbAgendas[0]?.dt_agendamento ?? null;
      const dtReferencia = getDataReferenciaContador(os.dt_inicio, dtAgendamento);

      const diasEmAberto = calcDiasEmAberto(dtReferencia, os.dt_fechamento);
      const resolvidoEm48h = calcResolvidoEm48h(dtReferencia, os.dt_fechamento);

      const status =
        os.st_resolvido === 'S' ? 'Concluido' :
        os.st_resolvido === 'E' ? 'Em Espera' : 'Pendente';

      return {
        idx: idx + 1,
        nu_chamado: os.nu_chamado,
        categoria: os.categoria?.ds_categoria_problema ?? '',
        tipo: os.tipo?.ds_tipo_servico ?? '',
        problema: os.ds_problema ?? '',
        sugestao: os.ds_sugestao ?? '',
        nomeCliente: os.cliente?.no_razao_social ?? '',
        status,
        dtChamado: os.dt_inicio ? os.dt_inicio.toISOString() : null,
        dtAgendamento: dtAgendamento ? dtAgendamento.toISOString() : null,
        dtReferenciaContador: dtReferencia ? dtReferencia.toISOString() : null,
        dtLimite: os.dt_limite_atendimento ? os.dt_limite_atendimento.toISOString() : null,
        dtConclusao: os.dt_fechamento ? os.dt_fechamento.toISOString() : null,
        diasEmAberto,
        resolvidoEm48h,
        intervencoes: os.intervencoes.map((iv: typeof os.intervencoes[0], i: number) => ({
          item: i + 1,
          data: iv.dt_intervencao.toISOString(),
          hrInicio: iv.hr_inicio ?? '',
          hrFim: iv.hr_fim ?? '',
          tecnico: iv.funcionario?.pessoa?.no_pessoa ?? 'N/A',
          observacao: iv.ds_observacao ?? '',
          nuDeslocamento: iv.nu_deslocamento ?? 0,
        })),
      };
    });

    const porStatus: Record<string, number> = {};
    const porCategoria: Record<string, number> = {};
    for (const a of atendimentos) {
      porStatus[a.status] = (porStatus[a.status] ?? 0) + 1;
      const cat = a.categoria || 'Sem categoria';
      porCategoria[cat] = (porCategoria[cat] ?? 0) + 1;
    }

    const total = atendimentos.length;
    const resolvidosEm48h = atendimentos.filter((a) => a.resolvidoEm48h).length;
    const clienteInfo = ordens[0]?.cliente ?? null;

    return serializePrisma({
      success: true,
      atendimentos,
      porStatus,
      porCategoria,
      total,
      resolvidosEm48h,
      clienteInfo,
    });
  } catch (e: any) {
    console.error('[getRelatorioAtendimentos] Erro:', e);
    return { success: false, error: e.message as string };
  }
}

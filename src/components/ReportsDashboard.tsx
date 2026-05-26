'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  FileDown, Filter, Loader2, TrendingUp, CheckCircle2,
  Clock, Users, BarChart2, AlertCircle, RefreshCw,
} from 'lucide-react';
import { getRelatorioVisitasMensais } from '@/app/actions/relatorios.actions';
import { ReportExportModal } from './ReportExportModal';

// ─── Paleta de Cores ───────────────────────────────────────────────────────
const GREEN_PRIMARY = '#22c55e';
const PALETTE = [
  '#22c55e', '#3b82f6', '#f59e0b', '#ef4444',
  '#8b5cf6', '#06b6d4', '#f97316', '#ec4899',
];

const STATUS_COLORS: Record<string, string> = {
  'Concluído':  '#22c55e',
  'Pendente':   '#f59e0b',
  'Em Espera':  '#3b82f6',
};

// ─── Helpers ───────────────────────────────────────────────────────────────
function fmtDate(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('pt-BR');
}

function defaultInicio() {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}
function defaultFim() {
  const d = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
  return d.toISOString().slice(0, 10);
}

// ─── Sub-componentes de Gráfico ───────────────────────────────────────────
const CustomTooltipBar = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 shadow-xl text-sm">
      <p className="text-gray-300 mb-1 font-medium">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.fill || p.color }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
};

const CustomTooltipPie = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const { name, value, percent } = payload[0];
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 shadow-xl text-sm">
      <p className="text-gray-100 font-semibold">{name}</p>
      <p className="text-gray-300">{value} chamados <span className="text-green-400">({(percent * 100).toFixed(1)}%)</span></p>
    </div>
  );
};

// ─── Cartão de Métrica ─────────────────────────────────────────────────────
function MetricCard({
  icon: Icon, label, value, sub, color = 'green',
}: {
  icon: any; label: string; value: string | number; sub?: string; color?: string;
}) {
  const colorMap: Record<string, string> = {
    green:  'from-green-500/20 to-green-500/5 border-green-500/30 text-green-400',
    blue:   'from-blue-500/20 to-blue-500/5 border-blue-500/30 text-blue-400',
    yellow: 'from-yellow-500/20 to-yellow-500/5 border-yellow-500/30 text-yellow-400',
    purple: 'from-purple-500/20 to-purple-500/5 border-purple-500/30 text-purple-400',
  };
  const cls = colorMap[color] ?? colorMap.green;
  return (
    <div className={`bg-gradient-to-br ${cls} border rounded-xl p-4 flex items-center gap-4`}>
      <div className={`p-2 rounded-lg bg-white/5`}>
        <Icon className={`w-5 h-5 ${cls.split(' ').pop()}`} />
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

// ─── Componente Principal ─────────────────────────────────────────────────
interface Props {
  clientes: { co_seq_pessoa_juridica: number; no_razao_social: string; nu_cnpj: string }[];
}

export function ReportsDashboard({ clientes }: Props) {
  const [clienteId, setClienteId]   = useState('');
  const [dataInicio, setDataInicio] = useState(defaultInicio);
  const [dataFim, setDataFim]       = useState(defaultFim);
  const [data, setData]             = useState<any>(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [showModal, setShowModal]   = useState(false);

  const loadData = useCallback(async (
    cId = clienteId, dI = dataInicio, dF = dataFim
  ) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getRelatorioVisitasMensais({
        clienteId: cId ? parseInt(cId) : undefined,
        dataInicio: dI,
        dataFim: dF,
      });
      if (res.success) {
        setData(res);
      } else {
        setError((res as any).error ?? 'Erro ao carregar relatório.');
        setData(null);
      }
    } catch (e: any) {
      setError(e.message ?? 'Erro de conexão.');
    } finally {
      setLoading(false);
    }
  }, [clienteId, dataInicio, dataFim]);

  useEffect(() => { loadData('', defaultInicio(), defaultFim()); }, []); // eslint-disable-line

  const selectedCliente = clientes.find(c => String(c.co_seq_pessoa_juridica) === clienteId);

  // Prepara dados para gráficos
  const statusData = data?.porStatus
    ? Object.entries(data.porStatus as Record<string, number>).map(([name, value]) => ({
        name, value, fill: STATUS_COLORS[name] ?? '#6b7280',
      }))
    : [];

  const catData = data?.porCategoria
    ? Object.entries(data.porCategoria as Record<string, number>)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 8)
        .map(([name, value], i) => ({ name, value, fill: PALETTE[i % PALETTE.length] }))
    : [];

  const slaData = data
    ? [
        { name: 'Sim (≤ 48h)', value: data.resolvidosEm48h ?? 0, fill: '#22c55e' },
        { name: 'Não (> 48h)',  value: Math.max(0, (data.concluidos ?? 0) - (data.resolvidosEm48h ?? 0)), fill: '#ef4444' },
        { name: 'Em aberto',    value: (data.total ?? 0) - (data.concluidos ?? 0), fill: '#f59e0b' },
      ].filter(d => d.value > 0)
    : [];

  const pctSla = data?.concluidos
    ? Math.round((data.resolvidosEm48h / data.concluidos) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6 space-y-6">

      {/* ── Cabeçalho ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-green-400" />
            Relatórios &amp; Exportação
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Dashboard analítico de atendimentos com exportação PDF profissional
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          disabled={!data || loading}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-lg transition-all shadow-lg shadow-green-900/30"
        >
          <FileDown className="w-4 h-4" />
          Gerar Relatório PDF
        </button>
      </div>

      {/* ── Filtros ── */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">
              Cliente
            </label>
            <select
              value={clienteId}
              onChange={e => setClienteId(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500 transition-colors"
            >
              <option value="">Todos os clientes</option>
              {clientes.map(c => (
                <option key={c.co_seq_pessoa_juridica} value={String(c.co_seq_pessoa_juridica)}>
                  {c.no_razao_social}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">
              Data Início
            </label>
            <input
              type="date"
              value={dataInicio}
              onChange={e => setDataInicio(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">
              Data Fim
            </label>
            <input
              type="date"
              value={dataFim}
              onChange={e => setDataFim(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500 transition-colors"
            />
          </div>
          <button
            onClick={() => loadData()}
            disabled={loading}
            className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-40 text-white font-medium px-4 py-2 rounded-lg transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Filter className="w-4 h-4" />}
            {loading ? 'Carregando...' : 'Aplicar Filtros'}
          </button>
          <button
            onClick={() => {
              const dI = defaultInicio(); const dF = defaultFim();
              setClienteId(''); setDataInicio(dI); setDataFim(dF);
              loadData('', dI, dF);
            }}
            className="flex items-center gap-2 text-gray-400 hover:text-white text-sm px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Limpar
          </button>
        </div>
      </div>

      {/* ── Erros ── */}
      {error && (
        <div className="flex items-center gap-3 bg-red-900/30 border border-red-700 rounded-xl p-4 text-red-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* ── Loading skeleton ── */}
      {loading && !data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-800 rounded-xl h-24" />
          ))}
        </div>
      )}

      {/* ── Conteúdo Principal ── */}
      {data && (
        <>
          {/* Métricas */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              icon={Users}
              label="Total de Chamados"
              value={data.total}
              sub={`Período: ${fmtDate(dataInicio)} – ${fmtDate(dataFim)}`}
              color="blue"
            />
            <MetricCard
              icon={CheckCircle2}
              label="Concluídos"
              value={data.concluidos}
              sub={`${data.total ? Math.round((data.concluidos / data.total) * 100) : 0}% do total`}
              color="green"
            />
            <MetricCard
              icon={Clock}
              label="Solução ≤ 48h"
              value={`${pctSla}%`}
              sub={`${data.resolvidosEm48h} de ${data.concluidos} concluídos`}
              color="yellow"
            />
            <MetricCard
              icon={TrendingUp}
              label="1° Atendimento"
              value={data.resolvidosNo1}
              sub="Resolvidos na 1ª visita"
              color="purple"
            />
          </div>

          {/* Gráficos — Linha 1: Status */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Barras por Status */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wide">
                Chamados por Status — Barras
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={statusData} barSize={44}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltipBar />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                  <Bar dataKey="value" name="Chamados" radius={[4, 4, 0, 0]}>
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Pizza por Status */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wide">
                Chamados por Status — Distribuição
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    label={({ name, percent }) =>
                      `${name}: ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltipPie />} />
                  <Legend
                    formatter={(value) => (
                      <span className="text-gray-300 text-sm">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gráficos — Linha 2: Categoria */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Barras por Categoria */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wide">
                Chamados por Categoria — Barras
              </h3>
              {catData.length === 0 ? (
                <div className="flex items-center justify-center h-[220px] text-gray-500 text-sm">
                  Sem dados de categoria no período
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={catData} layout="vertical" barSize={18}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={130}
                      tick={{ fill: '#9ca3af', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v: string) => v.length > 18 ? v.slice(0, 18) + '…' : v}
                    />
                    <Tooltip content={<CustomTooltipBar />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                    <Bar dataKey="value" name="Chamados" radius={[0, 4, 4, 0]}>
                      {catData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Pizza por Categoria */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wide">
                Chamados por Categoria — Distribuição
              </h3>
              {catData.length === 0 ? (
                <div className="flex items-center justify-center h-[220px] text-gray-500 text-sm">
                  Sem dados de categoria no período
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={catData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {catData.map((entry, i) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltipPie />} />
                    <Legend
                      formatter={(value) => (
                        <span className="text-gray-300 text-xs">
                          {value.length > 20 ? value.slice(0, 20) + '…' : value}
                        </span>
                      )}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* SLA 48h — Painel dedicado */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pizza SLA */}
            <div className="lg:col-span-1 bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wide">
                SLA — Solução em 48h
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={slaData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {slaData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltipPie />} />
                  <Legend formatter={(v) => <span className="text-gray-300 text-xs">{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
              <div className="text-center mt-2">
                <span className="text-3xl font-bold text-green-400">{pctSla}%</span>
                <p className="text-xs text-gray-400 mt-0.5">dos concluídos dentro do SLA</p>
              </div>
            </div>

            {/* Tabela SLA resumida */}
            <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-4 uppercase tracking-wide">
                Indicadores de SLA
              </h3>
              <div className="space-y-3">
                {[
                  {
                    label: 'Total de chamados no período',
                    value: data.total,
                    bar: 100,
                    color: 'bg-blue-500',
                  },
                  {
                    label: 'Concluídos',
                    value: data.concluidos,
                    bar: data.total ? (data.concluidos / data.total) * 100 : 0,
                    color: 'bg-green-500',
                  },
                  {
                    label: 'Concluídos em ≤ 48h (SLA OK)',
                    value: data.resolvidosEm48h,
                    bar: data.concluidos ? (data.resolvidosEm48h / data.concluidos) * 100 : 0,
                    color: 'bg-green-400',
                  },
                  {
                    label: 'Resolvidos no 1° atendimento',
                    value: data.resolvidosNo1,
                    bar: data.concluidos ? (data.resolvidosNo1 / data.concluidos) * 100 : 0,
                    color: 'bg-purple-500',
                  },
                  {
                    label: 'Pendentes / Em aberto',
                    value: data.total - data.concluidos,
                    bar: data.total ? ((data.total - data.concluidos) / data.total) * 100 : 0,
                    color: 'bg-yellow-500',
                  },
                ].map((row, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span>{row.label}</span>
                      <span className="font-semibold text-white">{row.value}</span>
                    </div>
                    <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${row.color} rounded-full transition-all duration-700`}
                        style={{ width: `${Math.min(100, row.bar)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tabela de chamados */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
                Overview — Chamados do Período
              </h3>
              <span className="text-xs text-gray-500 bg-gray-800 px-2.5 py-1 rounded-full">
                {data.chamados?.length ?? 0} registros
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-green-600/90 text-white">
                    {['Chamado', 'Categoria', 'Problema', 'Status', 'Abertura', '1ª Resp. (h)', 'Solução (h)', 'SLA 48h'].map(h => (
                      <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data.chamados as any[]).slice(0, 50).map((c: any, i: number) => (
                    <tr
                      key={c.nu_chamado}
                      className={i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-800/60'}
                    >
                      <td className="px-3 py-2 font-mono text-green-400 text-xs whitespace-nowrap">
                        {c.nu_chamado}
                      </td>
                      <td className="px-3 py-2 text-gray-300 text-xs">{c.categoria || '-'}</td>
                      <td className="px-3 py-2 text-gray-300 text-xs max-w-[220px] truncate">
                        {c.problema || '-'}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          c.status === 'Concluído'
                            ? 'bg-green-900/60 text-green-400'
                            : c.status === 'Em Espera'
                            ? 'bg-blue-900/60 text-blue-400'
                            : 'bg-yellow-900/60 text-yellow-400'
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-400 text-xs whitespace-nowrap">
                        {fmtDate(c.abertura)}
                        {c.dtAgendamento && (
                          <span className="text-blue-400 block text-[10px]">
                            Agend: {fmtDate(c.dtAgendamento)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-gray-300 text-xs text-right">
                        {c.primeiraResposta.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-gray-300 text-xs text-right">
                        {c.solucao.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        {c.resolvidoEm48h ? (
                          <CheckCircle2 className="w-4 h-4 text-green-400 mx-auto" />
                        ) : (
                          <span className="text-gray-600 text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {data.chamados?.length > 50 && (
                    <tr>
                      <td colSpan={8} className="text-center py-3 text-xs text-gray-500 bg-gray-900">
                        + {data.chamados.length - 50} registros adicionais incluídos na exportação PDF
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── Modal de Exportação ── */}
      {showModal && (
        <ReportExportModal
          onClose={() => setShowModal(false)}
          data={data}
          selectedCliente={selectedCliente ?? null}
          dataInicio={dataInicio}
          dataFim={dataFim}
          clientes={clientes}
          clienteId={clienteId}
        />
      )}
    </div>
  );
}

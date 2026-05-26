'use client';

import { useState, useEffect, useCallback } from 'react';
import { getRelatorioVisitasMensais } from '@/app/actions/relatorios.actions';
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  FileDown, Filter, Loader2, CalendarDays,
  Users, CheckCircle2, Clock, TrendingUp, AlertCircle,
} from 'lucide-react';

const CAT_COLORS = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

function fmtDate(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('pt-BR');
}

function defaultInicio() {
  // Primeiro dia do mês passado
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  d.setDate(1);
  return d.toISOString().slice(0, 10);
}

function defaultFim() {
  // Último dia do mês atual
  const d = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
  return d.toISOString().slice(0, 10);
}

interface Props {
  clientes: { co_seq_pessoa_juridica: number; no_razao_social: string; nu_cnpj: string }[];
}

export function RelatorioVisitasMensais({ clientes }: Props) {
  const [clienteId, setClienteId] = useState('');
  const [dataInicio, setDataInicio] = useState(defaultInicio);
  const [dataFim, setDataFim] = useState(defaultFim);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const loadData = useCallback(async (cId?: string, di?: string, df?: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await getRelatorioVisitasMensais({
        clienteId: (cId ?? clienteId) ? parseInt(cId ?? clienteId) : undefined,
        dataInicio: di ?? dataInicio,
        dataFim: df ?? dataFim,
      });
      if (res.success) {
        setData(res);
      } else {
        setError((res as any).error ?? 'Erro desconhecido ao carregar relatório.');
        setData(null);
      }
    } catch (e: any) {
      setError(e.message ?? 'Erro ao conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }, [clienteId, dataInicio, dataFim]);

  // Carrega automaticamente ao abrir a página
  useEffect(() => {
    loadData('', defaultInicio(), defaultFim());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCliente = clientes.find(c => String(c.co_seq_pessoa_juridica) === clienteId);

  const exportPDF = async () => {
    if (!data) return;
    setExporting(true);
    try {
      // Carrega imagem do cabeçalho como base64
      const headerImgData = await fetch(encodeURI('/CABEÇALHO PADRÃO ANYTIME.png'))
        .then(r => r.blob())
        .then(blob => new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        }));

      const { default: jsPDF } = await import('jspdf');
      const { default: autoTable } = await import('jspdf-autotable');

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 14;
      const HEADER_H = 42;
      const CONTENT_Y = 52;

      const clienteNome = selectedCliente?.no_razao_social ?? data.clienteInfo?.no_razao_social ?? 'Todos os Clientes';
      const cnpj = selectedCliente?.nu_cnpj ?? data.clienteInfo?.nu_cnpj ?? '-';

      const drawHeader = () => {
        doc.addImage(headerImgData, 'PNG', 0, 0, pageW, HEADER_H);

        // Barra de informações do cliente
        doc.setFillColor(245, 247, 250);
        doc.rect(0, HEADER_H, pageW, 9, 'F');
        doc.setDrawColor(34, 197, 94);
        doc.setLineWidth(0.3);
        doc.line(0, HEADER_H + 9, pageW, HEADER_H + 9);
        doc.setTextColor(60, 60, 60);
        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.text(`Cliente: ${clienteNome}`, margin, HEADER_H + 6);
        doc.text(`CNPJ: ${cnpj}`, pageW / 2, HEADER_H + 6, { align: 'center' });
        doc.text(`Período: ${fmtDate(dataInicio)} a ${fmtDate(dataFim)}`, pageW - margin, HEADER_H + 6, { align: 'right' });
      };

      drawHeader();
      let y = CONTENT_Y;

      doc.setTextColor(30, 30, 30);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text('Overview do mês', pageW / 2, y, { align: 'center' });
      y += 8;

      autoTable(doc, {
        startY: y,
        head: [['Chamado', 'Categoria', 'Problema', 'Status', 'Abertura', '1° Resp.', 'Solução']],
        body: (data.chamados as any[]).map((c: any) => [
          c.nu_chamado,
          c.categoria || '-',
          (c.problema || '-').slice(0, 55),
          c.status,
          fmtDate(c.abertura),
          c.primeiraResposta.toFixed(2),
          c.solucao.toFixed(2),
        ]),
        margin: { top: CONTENT_Y, bottom: 25, left: margin, right: margin },
        headStyles: { fillColor: [34, 197, 94], textColor: 255, fontStyle: 'bold', fontSize: 8 },
        bodyStyles: { fontSize: 7.5 },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        columnStyles: {
          0: { cellWidth: 24 }, 1: { cellWidth: 32 }, 2: { cellWidth: 60 },
          3: { cellWidth: 20 }, 4: { cellWidth: 22 }, 5: { cellWidth: 15 }, 6: { cellWidth: 15 },
        },
        didDrawPage: () => drawHeader(),
      });

      y = (doc as any).lastAutoTable.finalY + 12;
      if (y > pageH - 65) { doc.addPage(); drawHeader(); y = CONTENT_Y; }

      doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(30, 30, 30);
      doc.text('Indicadores do Período', margin, y); y += 7;

      autoTable(doc, {
        startY: y,
        body: [
          ['Total de Chamados', String(data.total)],
          ['Concluídos', String(data.concluidos)],
          ['% Resolvidos no 1° Atendimento', data.total > 0 ? `${((data.resolvidosNo1 / data.total) * 100).toFixed(1)}%` : '0%'],
          ['Resolvidos em 48hrs', `${data.resolvidosEm48h} (${data.total > 0 ? ((data.resolvidosEm48h / data.total) * 100).toFixed(1) : 0}%)`],
        ],
        margin: { top: CONTENT_Y, bottom: 25, left: margin, right: margin },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 80 }, 1: { cellWidth: 40 } },
        didDrawPage: () => drawHeader(),
      });

      y = (doc as any).lastAutoTable.finalY + 12;
      const catEntries = Object.entries(data.porCategoria as Record<string, number>);
      if (catEntries.length > 0) {
        if (y > pageH - 65) { doc.addPage(); drawHeader(); y = CONTENT_Y; }
        doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.setTextColor(30, 30, 30);
        doc.text('Chamados por Categoria', margin, y); y += 7;
        autoTable(doc, {
          startY: y,
          head: [['Categoria', 'Qtd.', '%']],
          body: catEntries.map(([cat, count]) => [cat, String(count), data.total > 0 ? `${((count / data.total) * 100).toFixed(1)}%` : '0%']),
          margin: { top: CONTENT_Y, bottom: 25, left: margin, right: margin },
          headStyles: { fillColor: [34, 197, 94], textColor: 255, fontStyle: 'bold', fontSize: 8 },
          bodyStyles: { fontSize: 8.5 },
          columnStyles: { 0: { cellWidth: 80 }, 1: { cellWidth: 20 }, 2: { cellWidth: 20 } },
          didDrawPage: () => drawHeader(),
        });
      }

      const pageCount = (doc.internal as any).getNumberOfPages?.() ?? 1;
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        const ph = doc.internal.pageSize.getHeight();

        // Losangos decorativos no canto inferior direito
        doc.setFillColor(77, 168, 32);
        doc.triangle(pageW - 15, ph - 28, pageW + 5, ph - 8, pageW - 35, ph - 8, 'F');
        doc.triangle(pageW - 15, ph - 8, pageW + 5, ph - 8, pageW - 35, ph - 8, 'F');
        doc.setFillColor(184, 224, 122);
        doc.triangle(pageW - 28, ph - 22, pageW - 18, ph - 12, pageW - 38, ph - 12, 'F');

        // Linha de contato
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text('(61) 3034-2270', margin, ph - 11);
        doc.text('www.anytimesolucoes.com.br', pageW / 2, ph - 11, { align: 'center' });
        doc.text('SCEN Trecho 3 Conjunto 3 Lote 2A/2B - Asa Norte | Brasília - DF', pageW - margin - 40, ph - 11, { align: 'right' });

        // Barra verde inferior
        doc.setFillColor(61, 145, 24);
        doc.rect(0, ph - 8, pageW, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7);
        doc.text('@anytimesolucoes', margin, ph - 3);
        doc.text(`Página ${i} de ${pageCount}`, pageW - margin, ph - 3, { align: 'right' });
        doc.text(new Date().toLocaleDateString('pt-BR'), pageW / 2, ph - 3, { align: 'center' });
      }

      const nomeArq = selectedCliente?.no_razao_social?.replace(/\s+/g, '_') ?? 'Todos';
      doc.save(`Relatorio_Visitas_Mensais_${nomeArq}_${dataInicio}_${dataFim}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  const porCategoriaChart = data
    ? Object.entries(data.porCategoria as Record<string, number>).map(([name, value]) => ({ name, value }))
    : [];

  const statusChart = data
    ? [
        { name: 'Concluído', value: data.concluidos },
        { name: 'Pendente/Espera', value: data.total - data.concluidos },
      ].filter(s => s.value > 0)
    : [];

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6 space-y-6">

      {/* ── Cabeçalho ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-green-400" />
            Visitas Mensais
          </h1>
          <p className="text-sm text-gray-400 mt-1">Overview mensal dos atendimentos por cliente</p>
        </div>
        {data && (
          <button
            onClick={exportPDF}
            disabled={exporting}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-lg transition-all shadow-lg shadow-green-900/30"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
            {exporting ? 'Gerando PDF...' : 'Exportar PDF'}
          </button>
        )}
      </div>

      {/* ── Filtros ── */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">Cliente</label>
            <select
              value={clienteId}
              onChange={e => setClienteId(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500 transition-colors"
            >
              <option value="">Todos os Clientes</option>
              {clientes.map(c => (
                <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>
                  {c.no_razao_social}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">Data Inicio</label>
            <input
              type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">Data Fim</label>
            <input
              type="date" value={dataFim} onChange={e => setDataFim(e.target.value)}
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
        </div>
      </div>

      {/* ── Erro ── */}
      {error && (
        <div className="flex items-center gap-3 bg-red-900/30 border border-red-700 rounded-xl p-4 text-red-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* ── Loading ── */}
      {loading && (
        <div className="flex items-center justify-center py-20 gap-3 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-green-400" />
          <span>Carregando dados...</span>
        </div>
      )}

      {/* ── Resultados ── */}
      {data && !loading && (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Chamados',     value: data.total,          icon: Users,       from: 'from-blue-500/20',   border: 'border-blue-500/30',   text: 'text-blue-400'   },
              { label: 'Concluidos',         value: data.concluidos,     icon: CheckCircle2, from: 'from-green-500/20',  border: 'border-green-500/30',  text: 'text-green-400'  },
              { label: '1 Atendimento',      value: `${data.total > 0 ? ((data.resolvidosNo1 / data.total) * 100).toFixed(0) : 0}%`, icon: TrendingUp, from: 'from-yellow-500/20', border: 'border-yellow-500/30', text: 'text-yellow-400' },
              { label: 'Resolv. em 48h',     value: `${data.resolvidosEm48h}/${data.total}`, icon: Clock, from: 'from-purple-500/20', border: 'border-purple-500/30', text: 'text-purple-400' },
            ].map((kpi, i) => (
              <div key={i} className={`bg-gradient-to-br ${kpi.from} to-transparent border ${kpi.border} rounded-xl p-4 flex items-center gap-4`}>
                <div className="p-2 rounded-lg bg-white/5">
                  <kpi.icon className={`w-5 h-5 ${kpi.text}`} />
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">{kpi.label}</p>
                  <p className="text-2xl font-bold text-white">{kpi.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Graficos */}
          {(porCategoriaChart.length > 0 || statusChart.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {statusChart.length > 0 && (
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Chamados por Status</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={statusChart} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={72}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        labelLine={{ stroke: '#6b7280' }}>
                        <Cell fill="#22c55e" /><Cell fill="#f59e0b" />
                      </Pie>
                      <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              {porCategoriaChart.length > 0 && (
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Chamados por Categoria</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={porCategoriaChart} layout="vertical">
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: '#9ca3af' }} width={130} axisLine={false} />
                      <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                      <Bar dataKey="value" radius={4}>
                        {porCategoriaChart.map((_, i) => <Cell key={i} fill={CAT_COLORS[i % CAT_COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {/* Historico */}
          {data.historico?.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Novos Chamados por Mes (Historico)</h3>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={data.historico} margin={{ left: 0, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                  <XAxis dataKey="mes" tick={{ fontSize: 9, fill: '#9ca3af' }} axisLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} allowDecimals={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="quantidade" stroke="#22c55e" strokeWidth={2} dot={{ r: 4, fill: '#22c55e' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Tabela overview */}
          {data.chamados.length > 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-800 flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">Overview do Periodo</h3>
                <span className="text-xs text-gray-500">({data.chamados.length} chamados)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-800 text-gray-400">
                      <th className="px-4 py-3 text-left font-semibold">Chamado</th>
                      <th className="px-4 py-3 text-left font-semibold">Cliente</th>
                      <th className="px-4 py-3 text-left font-semibold">Categoria</th>
                      <th className="px-4 py-3 text-left font-semibold">Problema</th>
                      <th className="px-4 py-3 text-left font-semibold">Status</th>
                      <th className="px-4 py-3 text-left font-semibold">Abertura</th>
                      <th className="px-4 py-3 text-right font-semibold">1 Resp. (h)</th>
                      <th className="px-4 py-3 text-right font-semibold">Solucao (h)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.chamados as any[]).map((c: any, i: number) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}>
                        <td className="px-4 py-2.5 font-mono font-bold text-green-400">{c.nu_chamado}</td>
                        <td className="px-4 py-2.5 text-gray-300 max-w-[110px] truncate" title={c.nomeCliente}>{c.nomeCliente || '-'}</td>
                        <td className="px-4 py-2.5 text-gray-300">{c.categoria || '-'}</td>
                        <td className="px-4 py-2.5 text-gray-300 max-w-[180px] truncate" title={c.problema}>{c.problema || '-'}</td>
                        <td className="px-4 py-2.5">
                          <span className={`font-bold px-2 py-0.5 rounded-full border ${
                            c.status === 'Concluido'
                              ? 'bg-green-900/60 text-green-400 border-green-700/40'
                              : c.status === 'Em Espera'
                              ? 'bg-blue-900/60 text-blue-400 border-blue-700/40'
                              : 'bg-yellow-900/60 text-yellow-400 border-yellow-700/40'
                          }`}>{c.status}</span>
                        </td>
                        <td className="px-4 py-2.5 text-gray-300">{fmtDate(c.abertura)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-300">{c.primeiraResposta.toFixed(2)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-300">{c.solucao.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-gray-500">
              <CalendarDays className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-bold">Nenhum chamado no periodo selecionado</p>
              <p className="text-xs mt-1">Ajuste o cliente ou o intervalo de datas.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

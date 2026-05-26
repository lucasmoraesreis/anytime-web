'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { getRelatorioAtendimentos } from '@/app/actions/relatorios.actions';
import {
  FileDown, Filter, Loader2, ClipboardList, ChevronDown, ChevronRight,
  AlertCircle, CheckCircle2, Clock, Users, RefreshCw, Search,
  Calendar, Tag,
} from 'lucide-react';

function fmtDate(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('pt-BR');
}

function fmtDateBR(str: string) {
  const [y, m, d] = str.split('-');
  return `${d}/${m}/${y}`;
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

const STATUS_STYLE: Record<string, string> = {
  'Concluido': 'bg-green-900/60 text-green-400 border-green-700/40',
  'Em Espera': 'bg-blue-900/60  text-blue-400  border-blue-700/40',
  'Pendente':  'bg-yellow-900/60 text-yellow-400 border-yellow-700/40',
};
const STATUS_LABEL: Record<string, string> = {
  'Concluido': 'Concluido',
  'Em Espera': 'Em Espera',
  'Pendente':  'Pendente',
};

function MetricCard({
  icon: Icon, label, value, sub, color,
}: { icon: any; label: string; value: string | number; sub?: string; color?: string }) {
  const c = color ?? 'green';
  const colors: Record<string, string> = {
    green:  'from-green-500/20 to-green-500/5  border-green-500/30 text-green-400',
    blue:   'from-blue-500/20  to-blue-500/5   border-blue-500/30  text-blue-400',
    yellow: 'from-yellow-500/20 to-yellow-500/5 border-yellow-500/30 text-yellow-400',
    purple: 'from-purple-500/20 to-purple-500/5 border-purple-500/30 text-purple-400',
  };
  const cls = colors[c] ?? colors.green;
  return (
    <div className={`bg-gradient-to-br ${cls} border rounded-xl p-4 flex items-center gap-4`}>
      <div className="p-2 rounded-lg bg-white/5">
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

interface Props {
  clientes: { co_seq_pessoa_juridica: number; no_razao_social: string; nu_cnpj: string }[];
}

export function RelatorioAtendimentos({ clientes }: Props) {
  const [clienteId, setClienteId]       = useState<string>('');
  const [dataInicio, setDataInicio]     = useState(defaultInicio);
  const [dataFim, setDataFim]           = useState(defaultFim);
  const [statusFiltro, setStatusFiltro] = useState<string>('');
  const [busca, setBusca]               = useState('');
  const [data, setData]                 = useState<any>(null);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState<string | null>(null);
  const [exporting, setExporting]       = useState(false);
  const [expanded, setExpanded]         = useState<Set<number>>(new Set());

  const loadData = useCallback(async (
    cId = clienteId, dInicio = dataInicio, dFim = dataFim,
  ) => {
    setLoading(true);
    setError(null);
    setExpanded(new Set());
    setBusca('');
    setStatusFiltro('');
    const res = await getRelatorioAtendimentos({
      clienteId: cId ? parseInt(cId) : undefined,
      dataInicio: dInicio,
      dataFim: dFim,
    });
    setLoading(false);
    if (res.success) {
      setData(res);
    } else {
      setError((res as any).error ?? 'Erro ao carregar dados.');
    }
  }, [clienteId, dataInicio, dataFim]);

  useEffect(() => {
    loadData('', defaultInicio(), defaultFim());
  }, []); // eslint-disable-line

  const atendimentos: any[] = useMemo(() => {
    if (!data?.atendimentos) return [];
    let list = data.atendimentos as any[];
    if (statusFiltro) list = list.filter((a: any) => a.status === statusFiltro);
    if (busca.trim()) {
      const q = busca.toLowerCase();
      list = list.filter((a: any) =>
        a.nu_chamado?.toLowerCase().includes(q) ||
        a.problema?.toLowerCase().includes(q) ||
        a.nomeCliente?.toLowerCase().includes(q) ||
        a.categoria?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [data, statusFiltro, busca]);

  const toggleExpand = (idx: number) =>
    setExpanded(prev => {
      const n = new Set(prev);
      n.has(idx) ? n.delete(idx) : n.add(idx);
      return n;
    });

  const expandAll   = () => setExpanded(new Set(atendimentos.map((_: any, i: number) => i)));
  const collapseAll = () => setExpanded(new Set());

  const selectedCliente = clientes.find(c => String(c.co_seq_pessoa_juridica) === clienteId);
  const totalOS     = data?.total ?? 0;
  const concluidos  = (Object.entries(data?.porStatus ?? {}).find(([k]) => k === 'Concluido')?.[1] as number) ?? 0;
  const sla48       = data?.resolvidosEm48h ?? 0;
  const totalInterv = useMemo(() =>
    (data?.atendimentos ?? []).reduce((s: number, a: any) => s + (a.intervencoes?.length ?? 0), 0),
  [data]);
  const pctSla = concluidos ? Math.round((sla48 / concluidos) * 100) : 0;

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
      const periodoStr = `${fmtDateBR(dataInicio)} a ${fmtDateBR(dataFim)}`;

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
        doc.text(`Período: ${periodoStr}`, pageW - margin, HEADER_H + 6, { align: 'right' });
      };

      const drawFooter = (pageNum: number, totalPages: number) => {
        const pw = doc.internal.pageSize.getWidth();
        const ph = doc.internal.pageSize.getHeight();

        // Losangos decorativos no canto inferior direito
        doc.setFillColor(77, 168, 32);
        doc.triangle(pw - 15, ph - 28, pw + 5, ph - 8, pw - 35, ph - 8, 'F');
        doc.triangle(pw - 15, ph - 8, pw + 5, ph - 8, pw - 35, ph - 8, 'F');
        doc.setFillColor(184, 224, 122);
        doc.triangle(pw - 28, ph - 22, pw - 18, ph - 12, pw - 38, ph - 12, 'F');

        // Linha de contato
        doc.setFontSize(6.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text('(61) 3034-2270', margin, ph - 11);
        doc.text('www.anytimesolucoes.com.br', pw / 2, ph - 11, { align: 'center' });
        doc.text('SCEN Trecho 3 Conjunto 3 Lote 2A/2B - Asa Norte | Brasília - DF', pw - margin - 40, ph - 11, { align: 'right' });

        // Barra verde inferior
        doc.setFillColor(61, 145, 24);
        doc.rect(0, ph - 8, pw, 8, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(7);
        doc.text('@anytimesolucoes', margin, ph - 3);
        doc.text(`Página ${pageNum} de ${totalPages}`, pw - margin, ph - 3, { align: 'right' });
        doc.text(new Date().toLocaleDateString('pt-BR'), pw / 2, ph - 3, { align: 'center' });
      };

      drawHeader();
      let y = CONTENT_Y;
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text('Relatório de Atendimentos', pageW / 2, y, { align: 'center' });
      y += 3;
      doc.setDrawColor(34, 197, 94);
      doc.setLineWidth(1);
      doc.line(margin, y + 2, pageW - margin, y + 2);
      y += 10;

      const cardData: Array<{ label: string; value: string; bg: [number,number,number]; accent: [number,number,number] }> = [
        { label: 'Total de OS',  value: String(totalOS),     bg: [219,234,254], accent: [37,99,235]  },
        { label: 'Concluídos',   value: String(concluidos),  bg: [220,252,231], accent: [21,128,61]  },
        { label: 'SLA ≤ 48h',   value: `${pctSla}%`,        bg: [254,249,195], accent: [133,77,14]  },
        { label: 'Intervenções', value: String(totalInterv), bg: [237,233,254], accent: [109,40,217] },
      ];
      const cW = (pageW - margin * 2 - 9) / 4;
      cardData.forEach((card, i) => {
        const cx = margin + i * (cW + 3);
        doc.setFillColor(...card.bg);
        doc.roundedRect(cx, y, cW, 22, 2, 2, 'F');
        doc.setFillColor(...card.accent);
        doc.roundedRect(cx, y, 3, 22, 1, 1, 'F');
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        doc.text(card.label, cx + 6, y + 7);
        doc.setFontSize(15);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...card.accent);
        doc.text(card.value, cx + 6, y + 18);
      });
      y += 30;

      const lista: any[] = data.atendimentos ?? [];
      for (let idx = 0; idx < lista.length; idx++) {
        const os = lista[idx];
        if (y > pageH - 55) { doc.addPage(); drawHeader(); y = CONTENT_Y; }

        doc.setFillColor(115, 191, 69);
        doc.rect(margin, y, pageW - margin * 2, 7, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.text(`O.S. ${os.nu_chamado}`, margin + 2, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.text(`Status: ${STATUS_LABEL[os.status] ?? os.status}`, margin + 42, y + 5);
        doc.text(`Abertura: ${fmtDate(os.dtChamado)}`, margin + 85, y + 5);
        if (os.dtAgendamento) doc.text(`Agend.: ${fmtDate(os.dtAgendamento)}`, margin + 130, y + 5);
        doc.text(`Dias: ${os.diasEmAberto}`, pageW - margin - 2, y + 5, { align: 'right' });
        y += 8;

        doc.setFillColor(248, 248, 252);
        doc.rect(margin, y, pageW - margin * 2, 7, 'F');
        doc.setTextColor(60, 60, 60);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text('SLA 48h:', margin + 2, y + 5);
        doc.setFont('helvetica', 'normal');
        if (os.resolvidoEm48h) {
          doc.setTextColor(34, 197, 94);
          doc.text('Sim', margin + 22, y + 5);
        } else {
          doc.setTextColor(os.status === 'Concluido' ? 239 : 161, os.status === 'Concluido' ? 68 : 161, os.status === 'Concluido' ? 68 : 161);
          doc.text(os.status === 'Concluido' ? 'Não' : 'Em aberto', margin + 22, y + 5);
        }
        doc.setTextColor(60, 60, 60);
        doc.setFont('helvetica', 'bold');
        doc.text('Categoria:', margin + 60, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.text(os.categoria || '-', margin + 82, y + 5);
        doc.setFont('helvetica', 'bold');
        doc.text('Tipo:', margin + 130, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.text(os.tipo || '-', margin + 143, y + 5);
        y += 8;

        if (os.problema) {
          const problemLines = doc.splitTextToSize(os.problema, pageW - margin * 2 - 26);
          const probH = Math.max(8, problemLines.length * 4 + 4);
          doc.setFillColor(255, 255, 255);
          doc.rect(margin, y, pageW - margin * 2, probH, 'F');
          doc.setTextColor(40, 40, 40);
          doc.setFontSize(7);
          doc.setFont('helvetica', 'bold');
          doc.text('Problema:', margin + 2, y + 4);
          doc.setFont('helvetica', 'normal');
          doc.text(problemLines, margin + 24, y + 4);
          y += probH + 1;
        }

        if (os.intervencoes?.length > 0) {
          autoTable(doc, {
            startY: y,
            head: [['Item', 'Data', 'H. Início', 'H. Fim', 'Técnico', 'Observação / Demanda Executada']],
            body: (os.intervencoes as any[]).map((iv: any) => [
              String(iv.item),
              fmtDate(iv.data),
              iv.hrInicio || '-',
              iv.hrFim || '-',
              iv.tecnico,
              iv.observacao || '-',
            ]),
            margin: { left: margin, right: margin },
            headStyles: { fillColor: [50, 50, 50], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
            bodyStyles: { fontSize: 7, textColor: [40, 40, 40] },
            alternateRowStyles: { fillColor: [248, 248, 252] },
            styles: { lineColor: [220, 220, 220], lineWidth: 0.1 },
            columnStyles: {
              0: { cellWidth: 9,  halign: 'center' },
              1: { cellWidth: 22 },
              2: { cellWidth: 18, halign: 'center' },
              3: { cellWidth: 18, halign: 'center' },
              4: { cellWidth: 35 },
              5: { cellWidth: 80 },
            },
            didDrawPage: () => drawHeader(),
          });
          y = (doc as any).lastAutoTable?.finalY ?? y;
        } else {
          doc.setFillColor(255, 255, 255);
          doc.rect(margin, y, pageW - margin * 2, 7, 'F');
          doc.setTextColor(160, 160, 160);
          doc.setFontSize(7);
          doc.setFont('helvetica', 'italic');
          doc.text('Sem intervenções registradas.', margin + 2, y + 5);
          y += 8;
        }

        y += 4;
        (doc as any).lastAutoTable = { finalY: y };
        if (idx < lista.length - 1) {
          doc.setDrawColor(200, 200, 200);
          doc.setLineWidth(0.2);
          doc.line(margin, y, pageW - margin, y);
          y += 3;
        }
      }

      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        drawFooter(p, totalPages);
      }

      const nomeArq = clienteNome.replace(/\s+/g, '_').slice(0, 30);
      doc.save(`Relatorio_Atendimentos_${nomeArq}_${dataInicio}_${dataFim}.pdf`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6 space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-green-400" />
            Relatorio de Atendimentos
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Historico detalhado de O.S. com intervencoes por tecnico
          </p>
        </div>
        {data && (
          <button
            onClick={exportPDF}
            disabled={exporting}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-lg transition-all shadow-lg shadow-green-900/30"
          >
            {exporting
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <FileDown className="w-4 h-4" />}
            {exporting ? 'Gerando PDF...' : 'Exportar PDF'}
          </button>
        )}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-400 uppercase tracking-wide mb-1.5">Cliente</label>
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

      {error && (
        <div className="flex items-center gap-3 bg-red-900/30 border border-red-700 rounded-xl p-4 text-red-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-20 gap-3 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-green-400" />
          <span>Carregando atendimentos...</span>
        </div>
      )}

      {data && !loading && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard icon={ClipboardList} label="Total de OS"  value={totalOS}      color="blue" />
          <MetricCard icon={CheckCircle2} label="Concluidos"    value={concluidos}   color="green" />
          <MetricCard icon={Clock}        label="SLA menor 48h" value={`${pctSla}%`} sub={`${sla48} de ${concluidos} concluidas`} color="yellow" />
          <MetricCard icon={Users}        label="Intervencoes"  value={totalInterv}  color="purple" />
        </div>
      )}

      {data && !loading && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Buscar por chamado, problema, cliente..."
              value={busca}
              onChange={e => setBusca(e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-green-500 transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {['', 'Concluido', 'Pendente', 'Em Espera'].map(st => (
              <button
                key={st}
                onClick={() => setStatusFiltro(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  statusFiltro === st
                    ? 'bg-green-600 border-green-500 text-white'
                    : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'
                }`}
              >
                {st === '' ? 'Todos' : STATUS_LABEL[st]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={expandAll}
              className="text-xs text-green-400 hover:text-green-300 px-2 py-1 rounded hover:bg-green-900/20 transition-colors"
            >
              Expandir todos
            </button>
            <span className="text-gray-700 text-xs">|</span>
            <button
              onClick={collapseAll}
              className="text-xs text-gray-400 hover:text-white px-2 py-1 rounded hover:bg-gray-800 transition-colors"
            >
              Recolher todos
            </button>
          </div>
        </div>
      )}

      {data && !loading && (
        <p className="text-xs text-gray-500">
          Exibindo <span className="text-green-400 font-semibold">{atendimentos.length}</span> de{' '}
          <span className="font-semibold">{totalOS}</span> atendimentos
        </p>
      )}

      {data && !loading && atendimentos.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Nenhum atendimento encontrado para os filtros selecionados.</p>
        </div>
      )}

      {data && !loading && atendimentos.length > 0 && (
        <div className="space-y-3">
          {atendimentos.map((os: any, i: number) => {
            const isOpen = expanded.has(i);
            const diasCor = os.diasEmAberto > 7
              ? 'text-red-400'
              : os.diasEmAberto > 3
              ? 'text-yellow-400'
              : 'text-gray-400';

            return (
              <div
                key={os.nu_chamado}
                className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden transition-all"
              >
                <button
                  onClick={() => toggleExpand(i)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-800/60 transition-colors text-left"
                >
                  <span className="text-gray-400 shrink-0">
                    {isOpen
                      ? <ChevronDown className="w-4 h-4" />
                      : <ChevronRight className="w-4 h-4" />}
                  </span>

                  <span className="font-mono text-xs font-bold text-green-400 bg-green-900/30 border border-green-700/40 px-2 py-0.5 rounded shrink-0">
                    #{os.nu_chamado}
                  </span>

                  <span className="text-sm text-gray-200 font-medium flex-1 truncate">
                    {os.problema || '(sem descricao)'}
                  </span>

                  {os.status === 'Concluido' && (
                    <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      os.resolvidoEm48h
                        ? 'bg-green-900/40 text-green-400 border-green-700/40'
                        : 'bg-red-900/40 text-red-400 border-red-700/40'
                    }`}>
                      {os.resolvidoEm48h ? 'SLA OK' : 'SLA Excedido'}
                    </span>
                  )}

                  <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_STYLE[os.status] ?? ''}`}>
                    {STATUS_LABEL[os.status] ?? os.status}
                  </span>

                  <span className={`shrink-0 text-xs font-semibold ${diasCor}`}>
                    {os.diasEmAberto}d
                  </span>
                </button>

                {isOpen && (
                  <div className="border-t border-gray-800 px-4 py-4 space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div className="bg-gray-800 rounded-lg p-3">
                        <p className="text-gray-500 flex items-center gap-1 mb-1">
                          <Calendar className="w-3 h-3" /> Abertura
                        </p>
                        <p className="text-white font-semibold">{fmtDate(os.dtChamado)}</p>
                        {os.dtAgendamento && (
                          <p className="text-green-400 mt-1 text-[10px]">
                            Agend.: {fmtDate(os.dtAgendamento)}
                            <span className="text-gray-500 ml-1">SLA conta daqui</span>
                          </p>
                        )}
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3">
                        <p className="text-gray-500 flex items-center gap-1 mb-1">
                          <Tag className="w-3 h-3" /> Categoria / Tipo
                        </p>
                        <p className="text-white font-semibold">{os.categoria || '-'}</p>
                        <p className="text-gray-400">{os.tipo || '-'}</p>
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3">
                        <p className="text-gray-500 mb-1">Conclusao</p>
                        <p className="text-white font-semibold">{fmtDate(os.dtConclusao)}</p>
                        {os.dtLimite && (
                          <p className="text-gray-400 text-[10px] mt-1">Limite: {fmtDate(os.dtLimite)}</p>
                        )}
                      </div>
                      <div className="bg-gray-800 rounded-lg p-3">
                        <p className="text-gray-500 mb-1">Dias em aberto</p>
                        <p className={`font-bold text-base ${diasCor}`}>{os.diasEmAberto}</p>
                        <p className="text-gray-500 text-[10px]">{os.intervencoes?.length ?? 0} intervencao(oes)</p>
                      </div>
                    </div>

                    {(os.problema || os.sugestao) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {os.problema && (
                          <div className="bg-gray-800/50 rounded-lg p-3">
                            <p className="text-gray-500 uppercase tracking-wide font-semibold mb-1">Problema / Solicitacao</p>
                            <p className="text-gray-200 leading-relaxed">{os.problema}</p>
                          </div>
                        )}
                        {os.sugestao && (
                          <div className="bg-gray-800/50 rounded-lg p-3">
                            <p className="text-gray-500 uppercase tracking-wide font-semibold mb-1">Sugestao / Solucao</p>
                            <p className="text-gray-200 leading-relaxed">{os.sugestao}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {os.intervencoes?.length > 0 ? (
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mb-2">
                          Intervencoes ({os.intervencoes.length})
                        </p>
                        <div className="overflow-x-auto rounded-lg border border-gray-700">
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="bg-gray-800 text-gray-400">
                                <th className="px-3 py-2 text-left font-semibold w-8">#</th>
                                <th className="px-3 py-2 text-left font-semibold">Data</th>
                                <th className="px-3 py-2 text-left font-semibold">Inicio</th>
                                <th className="px-3 py-2 text-left font-semibold">Fim</th>
                                <th className="px-3 py-2 text-left font-semibold">Tecnico</th>
                                <th className="px-3 py-2 text-left font-semibold">Observacao / Demanda Executada</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(os.intervencoes as any[]).map((iv: any, j: number) => (
                                <tr
                                  key={j}
                                  className={j % 2 === 0 ? 'bg-gray-900' : 'bg-gray-950'}
                                >
                                  <td className="px-3 py-2 text-gray-500 font-mono">{iv.item}</td>
                                  <td className="px-3 py-2 text-gray-300 whitespace-nowrap">{fmtDate(iv.data)}</td>
                                  <td className="px-3 py-2 text-gray-300 whitespace-nowrap font-mono">{iv.hrInicio || '-'}</td>
                                  <td className="px-3 py-2 text-gray-300 whitespace-nowrap font-mono">{iv.hrFim || '-'}</td>
                                  <td className="px-3 py-2 text-green-400 font-medium whitespace-nowrap">{iv.tecnico}</td>
                                  <td className="px-3 py-2 text-gray-300 max-w-xs">{iv.observacao || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-gray-600 italic">Sem intervencoes registradas.</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

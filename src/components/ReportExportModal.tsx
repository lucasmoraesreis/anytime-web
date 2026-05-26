'use client';

/**
 * ReportExportModal.tsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Modal de seleção de seções + Motor completo de exportação para PDF.
 *
 * Identidade visual replicada dos PDFs de referência:
 *   • Cabeçalho: fundo preto (#141414), logo Anytime verde, dados do cliente
 *   • Tabela Visitas: header verde #22C45E, rows alternados #F5F5F5 / #FFFFFF
 *   • Tabela OS:      header verde #73BF45, rows alternados #F8F8FC / #FFFFFF
 *   • Page-break automático para gráficos e intervenções agrupadas
 */

import { useState } from 'react';
import {
  X, FileDown, Loader2, CheckSquare, Square,
  LayoutDashboard, BarChart2, CalendarDays, ClipboardList,
} from 'lucide-react';
import { getRelatorioAtendimentos } from '@/app/actions/relatorios.actions';

// ─── Tipos ─────────────────────────────────────────────────────────────────

export interface ExportSection {
  id: string;
  label: string;
  description: string;
  icon: any;
}

interface ModalProps {
  onClose: () => void;
  data: any;           // dados do relatório de visitas (já carregados)
  selectedCliente: { co_seq_pessoa_juridica: number; no_razao_social: string; nu_cnpj: string } | null;
  dataInicio: string;
  dataFim: string;
  clientes: { co_seq_pessoa_juridica: number; no_razao_social: string; nu_cnpj: string }[];
  clienteId: string;
}

// ─── Seções disponíveis ────────────────────────────────────────────────────

const SECTIONS: ExportSection[] = [
  {
    id: 'overview',
    label: 'Capa / Visão Geral do Mês',
    description: 'Métricas principais, totais e overview de chamados',
    icon: LayoutDashboard,
  },
  {
    id: 'graficos',
    label: 'Gráficos Analíticos',
    description: 'Status, Categoria e indicadores de SLA (tabela)',
    icon: BarChart2,
  },
  {
    id: 'visitas',
    label: 'Relatório de Visitas Mensais',
    description: 'Lista resumida de chamados: nº, categoria, problema, status, 1ª resp., solução',
    icon: CalendarDays,
  },
  {
    id: 'atendimentos',
    label: 'Relatório de Atendimentos',
    description: 'Lista detalhada com intervenções, hora início/fim, técnico, observação',
    icon: ClipboardList,
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────

function fmtDate(iso: string | null) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('pt-BR');
}

function fmtDateBR(str: string) {
  const [y, m, d] = str.split('-');
  return `${d}/${m}/${y}`;
}

// ─── Motor de PDF ──────────────────────────────────────────────────────────

async function gerarPDF(opts: {
  sections: string[];
  data: any;
  atendimentos: any;
  selectedCliente: ModalProps['selectedCliente'];
  dataInicio: string;
  dataFim: string;
}) {
  const { sections, data, atendimentos, selectedCliente, dataInicio, dataFim } = opts;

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
  const HEADER_H = 42;   // altura da imagem do cabeçalho em mm
  const CONTENT_Y = 52;  // y onde o conteúdo começa (após cabeçalho + barra de info)

  const clienteNome = selectedCliente?.no_razao_social
    ?? data?.clienteInfo?.no_razao_social
    ?? 'Todos os Clientes';
  const cnpj = selectedCliente?.nu_cnpj
    ?? data?.clienteInfo?.nu_cnpj
    ?? '-';
  const periodoStr = `${fmtDateBR(dataInicio)} a ${fmtDateBR(dataFim)}`;

  // ── drawHeader: imagem oficial Anytime ────────────────────────────────
  const drawHeader = (doc: InstanceType<typeof jsPDF>) => {
    const pw = doc.internal.pageSize.getWidth();
    doc.addImage(headerImgData, 'PNG', 0, 0, pw, HEADER_H);

    // Barra de informações do cliente abaixo da imagem
    doc.setFillColor(245, 247, 250);
    doc.rect(0, HEADER_H, pw, 9, 'F');
    doc.setDrawColor(34, 197, 94);
    doc.setLineWidth(0.3);
    doc.line(0, HEADER_H + 9, pw, HEADER_H + 9);
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`Cliente: ${clienteNome}`, margin, HEADER_H + 6);
    doc.text(`CNPJ: ${cnpj}`, pw / 2, HEADER_H + 6, { align: 'center' });
    doc.text(`Período: ${periodoStr}`, pw - margin, HEADER_H + 6, { align: 'right' });
  };

  // ── drawFooter: rodapé com contato Anytime ────────────────────────────
  const drawFooter = (doc: InstanceType<typeof jsPDF>, pageNum: number, totalPages: number) => {
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();

    // Losangos decorativos no canto inferior direito (como no template)
    doc.setFillColor(77, 168, 32); // #4da820
    doc.triangle(
      pw - 15, ph - 28,   // ponto superior
      pw + 5, ph - 8,     // ponto direito (fora da página)
      pw - 35, ph - 8,    // ponto esquerdo
      'F'
    );
    doc.triangle(
      pw - 15, ph - 8,    // ponto inferior (fora da página)
      pw + 5, ph - 8,     // ponto direito
      pw - 35, ph - 8,    // ponto esquerdo
      'F'
    );
    doc.setFillColor(184, 224, 122); // #b8e07a
    doc.triangle(
      pw - 28, ph - 22,
      pw - 18, ph - 12,
      pw - 38, ph - 12,
      'F'
    );

    // Linha de contato
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text('(61) 3034-2270', margin, ph - 11);
    doc.text('www.anytimesolucoes.com.br', pw / 2, ph - 11, { align: 'center' });
    doc.text('SCEN Trecho 3 Conjunto 3 Lote 2A/2B - Asa Norte | Brasília - DF', pw - margin - 40, ph - 11, { align: 'right' });

    // Barra verde inferior
    doc.setFillColor(61, 145, 24); // #3d9118 — verde escuro do template
    doc.rect(0, ph - 8, pw, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text('@anytimesolucoes', margin, ph - 3);
    doc.text(`Página ${pageNum} de ${totalPages}`, pw - margin, ph - 3, { align: 'right' });
    doc.text(new Date().toLocaleDateString('pt-BR'), pw / 2, ph - 3, { align: 'center' });
  };

  // ── sectionTitle ───────────────────────────────────────────────────────
  const sectionTitle = (doc: InstanceType<typeof jsPDF>, title: string, y: number) => {
    const pw = doc.internal.pageSize.getWidth();
    doc.setFillColor(245, 247, 250);
    doc.rect(margin, y - 5, pw - margin * 2, 8, 'F');
    doc.setDrawColor(34, 197, 94);
    doc.setLineWidth(0.8);
    doc.line(margin, y - 5, margin, y + 3);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text(title, margin + 3, y + 0.5);
    return y + 8;
  };

  // ─────────────────────────────────────────────────────────────────────
  // CONSTRUÇÃO DO DOCUMENTO
  // ─────────────────────────────────────────────────────────────────────

  const ensurePage = (doc: InstanceType<typeof jsPDF>, minSpace: number = 40) => {
    const ph = doc.internal.pageSize.getHeight();
    const cur = (doc as any).lastAutoTable?.finalY ?? CONTENT_Y;
    if (cur + minSpace > ph - 25) {
      doc.addPage();
      drawHeader(doc);
      return CONTENT_Y;
    }
    return cur;
  };

  // Inicializa primeira página
  drawHeader(doc);

  // ── SEÇÃO: Overview / Capa ────────────────────────────────────────────
  if (sections.includes('overview') && data) {
    let y = CONTENT_Y;

    // Título principal
    doc.setFontSize(15);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text('Overview do Mês', pageW / 2, y, { align: 'center' });
    y += 3;

    // Linha decorativa
    doc.setDrawColor(34, 197, 94);
    doc.setLineWidth(1);
    doc.line(margin, y + 2, pageW - margin, y + 2);
    y += 8;

    // Cards de métricas (2 linhas × 2 cols)
    const total      = data.total ?? 0;
    const concluidos = data.concluidos ?? 0;
    const sla48      = data.resolvidosEm48h ?? 0;
    const no1        = data.resolvidosNo1 ?? 0;
    const pctSla     = concluidos ? Math.round((sla48 / concluidos) * 100) : 0;

    const cards = [
      { label: 'Total de Chamados', value: String(total),      bg: [219, 234, 254] as [number,number,number], accent: [37, 99, 235] as [number,number,number] },
      { label: 'Concluídos',        value: String(concluidos), bg: [220, 252, 231] as [number,number,number], accent: [21, 128, 61] as [number,number,number] },
      { label: 'SLA ate 48h',        value: `${pctSla}%`,       bg: [254, 249, 195] as [number,number,number], accent: [133, 77, 14] as [number,number,number] },
      { label: '1° Atendimento',    value: String(no1),        bg: [237, 233, 254] as [number,number,number], accent: [109, 40, 217] as [number,number,number] },
    ];

    const cardW = (pageW - margin * 2 - 9) / 4;
    cards.forEach((card, i) => {
      const cx = margin + i * (cardW + 3);
      doc.setFillColor(...card.bg);
      doc.roundedRect(cx, y, cardW, 22, 2, 2, 'F');
      doc.setFillColor(...card.accent);
      doc.roundedRect(cx, y, 3, 22, 1, 1, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      doc.text(card.label, cx + 6, y + 7);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...card.accent);
      doc.text(card.value, cx + 6, y + 18);
    });
    y += 30;

    (doc as any).lastAutoTable = { finalY: y };
  }

  // ── SEÇÃO: Gráficos (tabelas analíticas no PDF) ───────────────────────
  if (sections.includes('graficos') && data) {
    let y = ensurePage(doc, 60);
    y = sectionTitle(doc, 'Análise Gráfica — Status e Categoria', y + 4);
    y += 2;

    // Tabela de Status
    autoTable(doc, {
      startY: y,
      head: [['Status', 'Quantidade', '% do Total']],
      body: Object.entries((data.porStatus ?? {}) as Record<string, number>).map(([s, v]) => [
        s, String(v), `${data.total ? ((v / data.total) * 100).toFixed(1) : 0}%`,
      ]),
      margin: { top: CONTENT_Y, bottom: 25, left: margin, right: pageW / 2 + 3 },
      headStyles: {
        fillColor: [34, 197, 94], textColor: 255, fontStyle: 'bold', fontSize: 8,
      },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: {
        0: { cellWidth: 50 }, 1: { cellWidth: 28, halign: 'center' }, 2: { cellWidth: 28, halign: 'center' },
      },
      didDrawPage: () => drawHeader(doc),
    });

    // Tabela de Categoria (coluna direita — mesma posição Y inicial)
    autoTable(doc, {
      startY: y,
      head: [['Categoria', 'Qtd']],
      body: Object.entries((data.porCategoria ?? {}) as Record<string, number>)
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 10)
        .map(([cat, qtd]) => [cat || 'Sem categoria', String(qtd)]),
      margin: { top: CONTENT_Y, bottom: 25, left: pageW / 2 + 3, right: margin },
      headStyles: {
        fillColor: [115, 191, 69], textColor: 255, fontStyle: 'bold', fontSize: 8,
      },
      bodyStyles: { fontSize: 7.5 },
      alternateRowStyles: { fillColor: [248, 248, 252] },
      columnStyles: {
        0: { cellWidth: 65 }, 1: { cellWidth: 20, halign: 'center' },
      },
      didDrawPage: () => drawHeader(doc),
    });

    y = Math.max((doc as any).lastAutoTable?.finalY ?? y, y) + 8;
    (doc as any).lastAutoTable = { finalY: y };

    // Tabela SLA
    y = ensurePage(doc, 50);
    y = sectionTitle(doc, 'Indicadores de SLA (Acordo de Nível de Serviço)', y + 4);

    const total      = data.total ?? 0;
    const concluidos = data.concluidos ?? 0;
    const sla48      = data.resolvidosEm48h ?? 0;
    const no1        = data.resolvidosNo1 ?? 0;

    autoTable(doc, {
      startY: y + 2,
      head: [['Indicador', 'Quantidade', '% Base', 'Referência']],
      body: [
        ['Total de chamados no período', String(total),      '100%', 'Total'],
        ['Concluídos',                   String(concluidos), `${total ? ((concluidos / total) * 100).toFixed(1) : 0}%`, 'Total'],
        ['Concluidos em ate 48h (SLA OK)', String(sla48),     `${concluidos ? ((sla48 / concluidos) * 100).toFixed(1) : 0}%`, 'Concluídos'],
        ['Resolvidos no 1° atendimento', String(no1),       `${concluidos ? ((no1 / concluidos) * 100).toFixed(1) : 0}%`, 'Concluídos'],
        ['Pendentes / Em aberto',        String(total - concluidos), `${total ? (((total - concluidos) / total) * 100).toFixed(1) : 0}%`, 'Total'],
      ],
      margin: { top: CONTENT_Y, bottom: 25, left: margin, right: margin },
      headStyles: { fillColor: [30, 30, 30], textColor: 255, fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      columnStyles: {
        0: { cellWidth: 90 },
        1: { cellWidth: 30, halign: 'center' },
        2: { cellWidth: 30, halign: 'center' },
        3: { cellWidth: 30, halign: 'center' },
      },
      didDrawPage: () => drawHeader(doc),
    });
  }

  // ── SEÇÃO: Relatório de Visitas Mensais ───────────────────────────────
  if (sections.includes('visitas') && data?.chamados) {
    let y = ensurePage(doc, 60);
    y = sectionTitle(doc, 'Relatório de Visitas Mensais', y + 4);

    autoTable(doc, {
      startY: y + 2,
      head: [['Chamado', 'Categoria', 'Problema', 'Status', 'Abertura', '1ª Resp.', 'Solução']],
      body: (data.chamados as any[]).map((c: any) => [
        c.nu_chamado,
        c.categoria || '-',
        (c.problema || '-').slice(0, 55),
        c.status,
        fmtDate(c.abertura),
        c.primeiraResposta?.toFixed(2) ?? '0.00',
        c.solucao?.toFixed(2) ?? '0.00',
      ]),
      margin: { top: CONTENT_Y, bottom: 25, left: margin, right: margin },
      headStyles: {
        fillColor: [34, 197, 94],   // Verde Visitas: #22C45E = RGB(34,196,94)
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8,
      },
      bodyStyles: { fontSize: 7.5, textColor: [30, 30, 30] },
      alternateRowStyles: { fillColor: [245, 245, 245] },   // #F5F5F5
      styles: { lineColor: [220, 220, 220], lineWidth: 0.1 },
      columnStyles: {
        0: { cellWidth: 24, fontStyle: 'bold' },
        1: { cellWidth: 32 },
        2: { cellWidth: 58 },
        3: { cellWidth: 22 },
        4: { cellWidth: 22 },
        5: { cellWidth: 16, halign: 'right' },
        6: { cellWidth: 16, halign: 'right' },
      },
      didDrawPage: () => drawHeader(doc),
    });
  }

  // ── SEÇÃO: Relatório de Atendimentos ──────────────────────────────────
  if (sections.includes('atendimentos') && atendimentos?.atendimentos) {
    const ats: any[] = atendimentos.atendimentos;

    // Cada OS com suas intervenções agrupadas
    for (let idx = 0; idx < ats.length; idx++) {
      const at = ats[idx];

      let y = ensurePage(doc, 55);

      if (idx === 0 || y === CONTENT_Y) {
        y = sectionTitle(doc, 'Relatório de Atendimentos — Detalhado', y + 4);
        y += 2;
      }

      // Cabeçalho da O.S.
      doc.setFillColor(115, 191, 69);   // Verde OS: #73BF45 = RGB(115,191,69)
      doc.rect(margin, y, pageW - margin * 2, 7, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(`O.S. ${at.nu_chamado}`, margin + 2, y + 5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.text(`Status: ${at.status}`, margin + 50, y + 5);
      doc.text(`Abertura: ${fmtDate(at.dtChamado)}`, margin + 95, y + 5);
      if (at.dtAgendamento) {
        doc.text(`Agendamento: ${fmtDate(at.dtAgendamento)}`, margin + 145, y + 5);
      }
      doc.text(`Dias abertos: ${at.diasEmAberto}`, pageW - margin - 30, y + 5, { align: 'right' });
      y += 8;

      // Descrição do problema
      doc.setFillColor(248, 248, 252);  // #F8F8FC
      doc.rect(margin, y, pageW - margin * 2, 8, 'F');
      doc.setTextColor(60, 60, 60);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.text('Problema:', margin + 2, y + 4);
      doc.setFont('helvetica', 'normal');
      const probText = (at.problema || '-').slice(0, 120);
      doc.text(probText, margin + 22, y + 4);
      y += 9;

      // Intervenções
      if (at.intervencoes?.length > 0) {
        autoTable(doc, {
          startY: y,
          head: [['Item', 'Data', 'H. Início', 'H. Fim', 'Técnico', 'Observação / Demanda Executada']],
          body: at.intervencoes.map((iv: any) => [
            String(iv.item),
            fmtDate(iv.data),
            iv.hrInicio || '-',
            iv.hrFim || '-',
            iv.tecnico,
            (iv.observacao || '-').slice(0, 80),
          ]),
          margin: { top: CONTENT_Y, bottom: 25, left: margin, right: margin },
          headStyles: {
            fillColor: [50, 50, 50],
            textColor: 255,
            fontStyle: 'bold',
            fontSize: 7.5,
          },
          bodyStyles: { fontSize: 7, textColor: [40, 40, 40] },
          alternateRowStyles: { fillColor: [248, 248, 252] },  // #F8F8FC
          styles: { lineColor: [220, 220, 220], lineWidth: 0.1 },
          columnStyles: {
            0: { cellWidth: 9,  halign: 'center' },
            1: { cellWidth: 22 },
            2: { cellWidth: 18, halign: 'center' },
            3: { cellWidth: 18, halign: 'center' },
            4: { cellWidth: 35 },
            5: { cellWidth: 80 },
          },
          didDrawPage: () => drawHeader(doc),
        });
        y = (doc as any).lastAutoTable?.finalY ?? y;
      } else {
        doc.setFillColor(255, 255, 255);
        doc.rect(margin, y, pageW - margin * 2, 8, 'F');
        doc.setTextColor(150, 150, 150);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        doc.text('Sem intervenções registradas.', margin + 2, y + 5);
        y += 9;
      }

      y += 4;
      (doc as any).lastAutoTable = { finalY: y };

      // Separador leve entre OSs (exceto última)
      if (idx < ats.length - 1) {
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.2);
        doc.line(margin, y, pageW - margin, y);
        y += 2;
        (doc as any).lastAutoTable = { finalY: y };
      }
    }
  }

  // ── Numerar páginas e adicionar rodapé ────────────────────────────────
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawFooter(doc, p, totalPages);
  }

  // ── Salvar ─────────────────────────────────────────────────────────────
  const fileName = `Relatorio_Anytime_${clienteNome.replace(/\s+/g, '_').slice(0, 30)}_${dataInicio}_${dataFim}.pdf`;
  doc.save(fileName);
}

// ─── Componente Modal ──────────────────────────────────────────────────────

export function ReportExportModal({
  onClose, data, selectedCliente, dataInicio, dataFim, clientes, clienteId,
}: ModalProps) {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(['overview', 'graficos', 'visitas', 'atendimentos'])
  );
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress]   = useState('');

  const toggle = (id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleExport = async () => {
    if (selected.size === 0) return;
    setExporting(true);

    try {
      let atendimentos: any = null;

      if (selected.has('atendimentos')) {
        setProgress('Carregando dados de atendimentos…');
        atendimentos = await getRelatorioAtendimentos({
          clienteId: clienteId ? parseInt(clienteId) : undefined,
          dataInicio,
          dataFim,
        });
      }

      setProgress('Gerando PDF…');
      await gerarPDF({
        sections: Array.from(selected),
        data,
        atendimentos,
        selectedCliente,
        dataInicio,
        dataFim,
      });

      setProgress('');
      onClose();
    } catch (e: any) {
      setProgress('Erro ao gerar PDF: ' + (e.message ?? 'desconhecido'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

        {/* Header do modal */}
        <div className="flex items-center justify-between p-5 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <FileDown className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h2 className="font-bold text-white text-lg">Gerar Relatório PDF</h2>
              <p className="text-xs text-gray-400">Seleciona as seções a incluir no documento</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info do documento */}
        <div className="px-5 pt-4 pb-2">
          <div className="bg-gray-800/60 rounded-lg p-3 text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-400">Cliente:</span>
              <span className="text-white font-medium">
                {selectedCliente?.no_razao_social ?? 'Todos os clientes'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">CNPJ:</span>
              <span className="text-white">{selectedCliente?.nu_cnpj ?? '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Período:</span>
              <span className="text-white">
                {fmtDateBR(dataInicio)} a {fmtDateBR(dataFim)}
              </span>
            </div>
          </div>
        </div>

        {/* Seções */}
        <div className="px-5 py-3 space-y-2">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
            Seções do Documento
          </p>
          {SECTIONS.map(section => {
            const isSelected = selected.has(section.id);
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                onClick={() => toggle(section.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                  isSelected
                    ? 'bg-green-500/10 border-green-500/40 text-white'
                    : 'bg-gray-800/40 border-gray-700/50 text-gray-400 hover:border-gray-600'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-green-500/20' : 'bg-gray-700/50'}`}>
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-green-400' : 'text-gray-500'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${isSelected ? 'text-white' : 'text-gray-300'}`}>
                    {section.label}
                  </p>
                  <p className="text-xs text-gray-500 truncate">{section.description}</p>
                </div>
                {isSelected
                  ? <CheckSquare className="w-5 h-5 text-green-400 shrink-0" />
                  : <Square    className="w-5 h-5 text-gray-600 shrink-0" />
                }
              </button>
            );
          })}
        </div>

        {/* Aviso SLA */}
        <div className="px-5 pb-2">
          <div className="bg-blue-900/20 border border-blue-800/40 rounded-lg p-2.5 text-xs text-blue-300">
            <strong>SLA Corrigido:</strong> O.S. com agendamento posterior à abertura têm o contador
            iniciado a partir da data de agendamento.
          </div>
        </div>

        {/* Footer do modal */}
        <div className="p-5 border-t border-gray-800 flex items-center justify-between gap-3">
          {/* Progress */}
          {progress && (
            <p className="text-xs text-gray-400 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-green-400" />
              {progress}
            </p>
          )}
          {!progress && (
            <p className="text-xs text-gray-500">
              {selected.size} seç{selected.size !== 1 ? 'ões' : 'ão'} selecionada{selected.size !== 1 ? 's' : ''}
            </p>
          )}

          <div className="flex gap-2 ml-auto">
            <button
              onClick={onClose}
              disabled={exporting}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleExport}
              disabled={exporting || selected.size === 0}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-2 rounded-lg transition-all text-sm"
            >
              {exporting ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Gerando…</>
              ) : (
                <><FileDown className="w-4 h-4" /> Exportar PDF</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

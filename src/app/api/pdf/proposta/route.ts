import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import prisma from "@/lib/prisma";
import fs from "fs";
import path from "path";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const proposalId = searchParams.get("id");

  if (!proposalId) {
    return NextResponse.json({ error: "ID da proposta é obrigatório" }, { status: 400 });
  }

  const p = await prisma.tb_proposta_rapida.findUnique({
    where: { co_seq_proposta: parseInt(proposalId) },
    include: { cliente: true },
  });

  if (!p) {
    return NextResponse.json({ error: "Proposta não encontrada" }, { status: 404 });
  }

  // Carrega imagem do cabeçalho
  const headerPath = path.join(process.cwd(), 'public', 'CABEÇALHO PADRÃO ANYTIME.png');
  let headerImgData: string | null = null;
  try {
    const buf = fs.readFileSync(headerPath);
    headerImgData = 'data:image/png;base64,' + buf.toString('base64');
  } catch { /* ignora se a imagem não existir */ }

  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const HEADER_H = 42;

  // ── Cabeçalho com imagem ──
  if (headerImgData) {
    doc.addImage(headerImgData, 'PNG', 0, 0, pageW, HEADER_H);
  } else {
    doc.setFillColor(61, 145, 24);
    doc.rect(0, 0, pageW, HEADER_H, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('Anytime - Soluções em Tecnologia', pageW / 2, 25, { align: 'center' });
  }

  // Barra info
  doc.setFillColor(245, 247, 250);
  doc.rect(0, HEADER_H, pageW, 9, 'F');
  doc.setDrawColor(34, 197, 94);
  doc.setLineWidth(0.3);
  doc.line(0, HEADER_H + 9, pageW, HEADER_H + 9);

  // ── Título ──
  let y = HEADER_H + 14;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text('ORÇAMENTO / PROPOSTA', pageW / 2, y, { align: 'center' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text(`Nº ${p.co_seq_proposta.toString().padStart(5, '0')}`, pageW - margin, y, { align: 'right' });
  y += 8;

  // Linha decorativa
  doc.setDrawColor(34, 197, 94);
  doc.setLineWidth(0.8);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // ── Cliente ──
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text('CLIENTE', margin, y);
  y += 6;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const clienteNome = p.cliente?.no_fantasia || p.cliente?.no_razao_social || p.no_cliente_avulso || "Não informado";
  doc.text(`Nome: ${clienteNome}`, margin, y);
  y += 5;
  if (p.cliente?.nu_cnpj) { doc.text(`CNPJ: ${p.cliente.nu_cnpj}`, margin, y); y += 5; }
  y += 4;

  // ── Descrição ──
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text('DESCRIÇÃO DO SERVIÇO / EQUIPAMENTO', margin, y);
  y += 2;
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.line(margin, y, pageW - margin, y);
  y += 5;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Objeto: ${p.ds_equipamento}`, margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  const splitServico = doc.splitTextToSize(p.ds_servico || "—", pageW - margin * 2);
  doc.text(splitServico, margin, y);
  y += splitServico.length * 5 + 10;

  // ── Valores ──
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(margin, y, pageW - margin * 2, 28, 2, 2, 'F');
  doc.setDrawColor(34, 197, 94);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, y, 3, 28, 1, 1, 'F');
  doc.setFillColor(34, 197, 94);
  doc.roundedRect(margin, y, 3, 28, 1, 1, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(80, 80, 80);
  doc.text('INVESTIMENTO TOTAL:', margin + 8, y + 10);
  doc.setFontSize(16);
  doc.setTextColor(21, 128, 61);
  doc.text(`R$ ${parseFloat(p.nu_valor as any).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, margin + 8, y + 22);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('VÁLIDO ATÉ:', pageW - margin - 50, y + 10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  doc.text(p.dt_validade ? new Date(p.dt_validade).toLocaleDateString('pt-BR') : 'Consultar', pageW - margin - 50, y + 18);

  // ── Rodapé profissional ──
  // Losangos decorativos
  doc.setFillColor(77, 168, 32);
  doc.triangle(pageW - 15, pageH - 28, pageW + 5, pageH - 8, pageW - 35, pageH - 8, 'F');
  doc.triangle(pageW - 15, pageH - 8, pageW + 5, pageH - 8, pageW - 35, pageH - 8, 'F');
  doc.setFillColor(184, 224, 122);
  doc.triangle(pageW - 28, pageH - 22, pageW - 18, pageH - 12, pageW - 38, pageH - 12, 'F');

  // Contatos
  doc.setFontSize(6.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('(61) 3034-2270', margin, pageH - 11);
  doc.text('www.anytimesolucoes.com.br', pageW / 2, pageH - 11, { align: 'center' });
  doc.text('SCEN Trecho 3 Conjunto 3 Lote 2A/2B - Asa Norte | Brasília - DF', pageW - margin - 40, pageH - 11, { align: 'right' });

  // Barra verde
  doc.setFillColor(61, 145, 24);
  doc.rect(0, pageH - 8, pageW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.text('@anytimesolucoes', margin, pageH - 3);
  doc.text(`Emitido: ${new Date().toLocaleDateString('pt-BR')}`, pageW - margin, pageH - 3, { align: 'right' });

  const buffer = Buffer.from(doc.output("arraybuffer"));
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="proposta_${p.co_seq_proposta}.pdf"`,
    },
  });
}

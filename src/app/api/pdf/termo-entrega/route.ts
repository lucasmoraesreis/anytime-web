import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const osId = searchParams.get("os_id");

  if (!osId) {
    return NextResponse.json({ error: "OS_ID é obrigatório" }, { status: 400 });
  }

  const os = await prisma.tb_ordem_servico.findUnique({
    where: { co_seq_ordem_servico: parseInt(osId) },
    include: {
      cliente: true,
      cliente_pf: true,
    },
  });

  if (!os) {
    return NextResponse.json({ error: "OS não encontrada" }, { status: 404 });
  }

  const doc = new jsPDF();
  
  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("TERMO DE ENTREGA DE EQUIPAMENTO", 105, 20, { align: "center" });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Ordem de Serviço Nº: O.S ${os.nu_ordem_servico} - ${new Date(os.dt_abertura).getFullYear()}`, 105, 28, { align: "center" });

  // Detalhes do Cliente
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("DADOS DO CLIENTE", 14, 45);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  
  const nomeCliente = os.cliente?.no_razao_social || os.cliente_pf?.no_pessoa || "Não informado";
  const docCliente = os.cliente?.nu_cnpj || os.cliente_pf?.nu_cpf || "Não informado";
  
  doc.text(`Nome/Razão Social: ${nomeCliente}`, 14, 52);
  doc.text(`CPF/CNPJ: ${docCliente}`, 14, 58);

  // Detalhes do Equipamento / Problema
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("DADOS DO SERVIÇO / EQUIPAMENTO", 14, 75);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  
  const splitTitle = doc.splitTextToSize(`Assunto / Título: ${os.ds_titulo || ""}`, 180);
  doc.text(splitTitle, 14, 82);

  const splitObs = doc.splitTextToSize(`Observação do Defeito: ${os.ds_observacao || ""}`, 180);
  doc.text(splitObs, 14, 82 + splitTitle.length * 5 + 5);

  // Termo de compromisso
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  const termoY = 82 + splitTitle.length * 5 + splitObs.length * 5 + 20;
  doc.text("DECLARAÇÃO DE RECEBIMENTO", 14, termoY);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  const termoText = "Declaro ter recebido da ANYTIME SERVIÇOS TÉCNICOS os equipamentos/materiais referentes à presente Ordem de Serviço, em perfeitas condições de uso e funcionamento, conforme o descrito acima. Dou o serviço como finalizado e aprovado.";
  const splitTermo = doc.splitTextToSize(termoText, 180);
  doc.text(splitTermo, 14, termoY + 8);

  // Assinaturas
  const assY = termoY + splitTermo.length * 5 + 40;
  
  doc.line(20, assY, 90, assY);
  doc.text("Assinatura do Técnico", 55, assY + 5, { align: "center" });

  doc.line(120, assY, 190, assY);
  doc.text("Assinatura do Cliente", 155, assY + 5, { align: "center" });

  doc.setFontSize(8);
  doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")}`, 105, 280, { align: "center" });

  const buffer = Buffer.from(doc.output("arraybuffer"));
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="termo_entrega_os_${os.nu_ordem_servico}.pdf"`,
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import "jspdf-autotable";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  
  const tipo = searchParams.get("tipo") || "entrega";
  const cliente = searchParams.get("cliente") || "Não informado";
  const documento = searchParams.get("documento") || "Não informado";
  const equipamento = searchParams.get("equipamento") || "Não informado";
  const observacao = searchParams.get("observacao") || "";
  const dataAtendimento = searchParams.get("dataAtendimento") || new Date().toLocaleDateString('pt-BR');

  const doc = new jsPDF();
  
  const titulos: Record<string, string> = {
    entrega: "TERMO DE ENTREGA DE EQUIPAMENTO",
    retirada: "TERMO DE RETIRADA DE EQUIPAMENTO",
    visita: "RELATÓRIO DE VISITA TÉCNICA"
  };

  const tituloPrincipal = titulos[tipo] || "TERMO DE COMPROMISSO";

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(tituloPrincipal, 105, 20, { align: "center" });

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`ANYTIME SOLUÇÕES EM TI`, 105, 28, { align: "center" });

  // Detalhes do Cliente
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("DADOS DO CLIENTE", 14, 45);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  
  doc.text(`Identificação: ${cliente}`, 14, 52);
  doc.text(`CPF/CNPJ: ${documento}`, 14, 58);
  doc.text(`Data: ${new Date(dataAtendimento).toLocaleDateString('pt-BR')}`, 14, 64);

  // Detalhes do Equipamento / Problema
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("DETALHES DO ITEM / ATENDIMENTO", 14, 80);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  
  const splitEquip = doc.splitTextToSize(`Equipamento: ${equipamento}`, 180);
  doc.text(splitEquip, 14, 87);

  const splitObs = doc.splitTextToSize(`Descrição/Observações: ${observacao}`, 180);
  doc.text(splitObs, 14, 87 + splitEquip.length * 5 + 5);

  // Termo de compromisso
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  const termoY = 87 + splitEquip.length * 5 + splitObs.length * 5 + 20;
  doc.text("DECLARAÇÃO", 14, termoY);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  
  let termoText = "";
  if (tipo === "entrega") {
    termoText = "Declaro ter recebido da ANYTIME os equipamentos/materiais descritos acima, em perfeitas condições de uso e funcionamento. Dou o serviço como finalizado e aprovado.";
  } else if (tipo === "retirada") {
    termoText = "Damos ciência que o equipamento acima foi retirado para análise técnica em laboratório especializado da ANYTIME. O prazo de orçamento será comunicado em breve.";
  } else {
    termoText = "Pelo presente, atestamos a realização da visita técnica na data e local informados para os fins descritos nas observações deste documento.";
  }

  const splitTermo = doc.splitTextToSize(termoText, 180);
  doc.text(splitTermo, 14, termoY + 8);

  // Assinaturas
  const assY = Math.min(240, termoY + splitTermo.length * 5 + 40);
  
  doc.line(20, assY, 90, assY);
  doc.text("ANYTIME (Técnico)", 55, assY + 5, { align: "center" });

  doc.line(120, assY, 190, assY);
  doc.text("Cliente (Assinatura)", 155, assY + 5, { align: "center" });

  doc.setFontSize(8);
  doc.text(`Documento gerado digitalmente pela plataforma Anytime Dashboard`, 105, 285, { align: "center" });

  const buffer = Buffer.from(doc.output("arraybuffer"));
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="termo_${tipo}.pdf"`,
    },
  });
}

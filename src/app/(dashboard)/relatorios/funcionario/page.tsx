import { Files } from "lucide-react";

export default function RelatorioFuncionarioPage() {
  const handleGeneratePDF = async () => {
    try {
      const { generateReportPDF } = await import("@/lib/pdf-service");
      await generateReportPDF({
        title: "Relatório de Atividade de Funcionários",
        filename: "relatorio_funcionario.pdf",
        filters: [{ label: "Status", value: "Em desenvolvimento" }],
        summary: [{ label: "Aviso", value: "Módulo em breve" }],
        tableHead: [["Nome", "Cargo", "Último Acesso", "Produtividade"]],
        tableBody: [
          ["Murilo Sales", "Analista Senior", "12/04/2026", "95%"],
          ["Lucas Moraes", "Gestor", "12/04/2026", "88%"]
        ]
      });
    } catch (e) {
      alert("Erro ao gerar PDF");
    }
  };

  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[1200px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Files className="w-7 h-7 text-emerald-400" />
              Relatório Funcionário
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Visualização de atividade e produtividade por funcionário.
            </p>
          </div>
          <button 
            onClick={handleGeneratePDF}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all"
          >
            Gerar PDF Demonstrativo
          </button>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-8 text-center text-neutral-500">
           Módulo de relatórios sendo integrado ao novo sistema de PDF.
        </div>
      </div>
    </div>
  );
}

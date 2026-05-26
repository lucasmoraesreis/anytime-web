import { getRelatorioGeral, getClientes, getFuncionarios, getCategorias } from "@/app/actions/system.actions";
import { RelatorioGeralClient } from "@/components/RelatorioGeralClient";

export const metadata = {
  title: "Relatório Geral | Anytime",
  description: "Portal unificado de relatórios e métricas operacionais.",
};

export default async function RelatoriosPage() {
  const [reportRes, clientesRes, tecnicosRes, categoriasRes] = await Promise.all([
    getRelatorioGeral({ status: "all" }),
    getClientes(),
    getFuncionarios(),
    getCategorias(),
  ]);

  if (!reportRes.success) {
    return (
      <div className="p-8 text-red-500 font-bold text-center h-[50vh] flex flex-col items-center justify-center">
        <p className="text-xl">Erro ao carregar sistema de relatórios</p>
        <p className="text-sm opacity-70 mt-2">{reportRes.error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-10 font-sans">
      <div className="max-w-7xl mx-auto">
        <RelatorioGeralClient 
          initialData={reportRes}
          clientes={clientesRes.success ? clientesRes.data : []}
          tecnicos={tecnicosRes.success ? tecnicosRes.data : []}
          categorias={categoriasRes.success ? categoriasRes.data : []}
        />
      </div>
    </div>
  );
}

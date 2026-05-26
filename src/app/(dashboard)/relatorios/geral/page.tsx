import { 
  getRelatorioGeral, 
  getClientes, 
  getFuncionarios, 
  getCategorias 
} from "@/app/actions/system.actions";
import { 
  getRotasReport, 
  getUltimaCotacaoGasolina 
} from "@/app/actions/rota.actions";
import { RelatorioGeralClient } from "@/components/RelatorioGeralClient";

export const metadata = {
  title: "Relatório Geral | Anytime",
  description: "Relatório unificado de atendimentos, desempenho e métricas operacionais.",
};

export default async function RelatorioGeralPage() {
  // Fetch everything needed for the unified reporting suite
  const [
    reportRes, 
    clientesRes, 
    tecnicosRes, 
    categoriasRes,
    rotasRes,
    gasolinaRes
  ] = await Promise.all([
    getRelatorioGeral({ status: "all" }) as Promise<any>,
    getClientes() as Promise<any>,
    getFuncionarios() as Promise<any>,
    getCategorias() as Promise<any>,
    getRotasReport() as Promise<any>,
    getUltimaCotacaoGasolina() as Promise<any>,
  ]);

  if (!reportRes.success) {
    return (
      <div className="p-8 text-red-500 font-bold uppercase tracking-widest text-center h-screen flex items-center justify-center">
        Erro ao carregar dados do relatório: {reportRes.error}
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
          initialRotas={rotasRes.success ? rotasRes.data : []}
          ultimaGasolina={gasolinaRes.success ? gasolinaRes.data : null}
        />
      </div>
    </div>
  );
}

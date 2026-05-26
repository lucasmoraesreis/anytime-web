import { TrendingDown } from "lucide-react";

export default function CustoGeralPage() {
  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[1200px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <TrendingDown className="w-7 h-7 text-emerald-400" />
              Relatório de Custo Geral
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Levantamento de custos operacionais e gerais consolidado (Em breve).
            </p>
          </div>
        </div>
         <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-8 text-center text-neutral-500">
           Módulo de relatórios em desenvolvimento pela equipe técnica.
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition, useCallback } from "react";
import { updateOrdemServico, deleteOrdemServico } from "@/app/actions/system.actions";
import { 
  Search, Loader2, Calendar, ClipboardList, CheckCircle2, Ticket, 
  Trash2, ChevronLeft, ChevronRight, Filter, X 
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

interface Props {
  ordens: any[];
  tecnicos: any[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
}

export function ChamadosGeralClient({ 
  ordens, 
  tecnicos, 
  totalCount, 
  totalPages, 
  currentPage 
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Estados locais para os filtros
  const [status, setStatus] = useState(searchParams.get("status") || "ALL");
  const [techId, setTechId] = useState(searchParams.get("techId") || "");
  const [ano, setAno] = useState(searchParams.get("ano") || "");
  const [dataInicio, setDataInicio] = useState(searchParams.get("dataInicio") || "");
  const [dataFim, setDataFim] = useState(searchParams.get("dataFim") || "");

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (status && status !== "ALL") params.set("status", status); else params.delete("status");
    if (techId) params.set("techId", techId); else params.delete("techId");
    if (ano) params.set("ano", ano); else params.delete("ano");
    if (dataInicio) params.set("dataInicio", dataInicio); else params.delete("dataInicio");
    if (dataFim) params.set("dataFim", dataFim); else params.delete("dataFim");
    params.set("page", "1"); // Voltar para pagina 1 ao filtrar
    router.push(`?${params.toString()}`);
  }, [status, techId, ano, dataInicio, dataFim, searchParams, router]);

  const clearFilters = () => {
    setStatus("ALL");
    setTechId("");
    setAno("");
    setDataInicio("");
    setDataFim("");
    router.push("/chamados/geral");
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    router.push(`?${params.toString()}`);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("⚠️ TEM CERTEZA? Esta O.S. será excluída permanentemente com todas as suas intervenções e comentários.")) return;
    
    startTransition(async () => {
      const res = await deleteOrdemServico(id);
      if (res.success) {
        alert("O.S. excluída com sucesso!");
        router.refresh();
      } else {
        alert("Erro ao excluir: " + res.error);
      }
    });
  };

  const anosDisponiveis = [];
  for (let y = 2026; y >= 2007; y--) anosDisponiveis.push(y);

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/dashboard" className="text-neutral-500 hover:text-white transition-colors text-sm">
                &larr; Voltar
              </Link>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                <Ticket className="w-7 h-7 text-indigo-400" />
                Histórico Geral de Chamados
              </h1>
              <span className="text-xs font-mono text-neutral-500 bg-neutral-800/70 px-2 py-0.5 rounded-md">
                {totalCount} registros totais
              </span>
            </div>
            <p className="text-neutral-500 text-sm ml-11">
              Visão global e gerencial de todas as O.S. do sistema
            </p>
          </div>
          
          <Link
            href="/chamados/abrir"
            className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold rounded-xl text-white transition-all shadow-lg active:scale-95"
          >
            + Nova OS
          </Link>
        </div>

        {/* Filters Container */}
        <div className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-6 shadow-2xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            
            {/* Status */}
            <div className="space-y-1.5 text-xs">
              <label className="text-neutral-500 font-bold flex items-center gap-2">
                <Filter className="w-3 h-3" /> STATUS
              </label>
              <select value={status} onChange={e => setStatus(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors">
                <option value="ALL">Todos os Status</option>
                <option value="N">Abertos</option>
                <option value="E">Em Análise</option>
                <option value="S">Resolvidos</option>
              </select>
            </div>

            {/* Técnico */}
            <div className="space-y-1.5 text-xs">
              <label className="text-neutral-500 font-bold flex items-center gap-2">Colaborador</label>
              <select value={techId} onChange={e => setTechId(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors">
                <option value="">Todos os Colaboradores</option>
                {tecnicos.map(t => (
                  <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>{t.pessoa?.no_pessoa}</option>
                ))}
              </select>
            </div>

            {/* Ano */}
            <div className="space-y-1.5 text-xs">
              <label className="text-neutral-500 font-bold flex items-center gap-2">Ano Específico</label>
              <select value={ano} onChange={e => setAno(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors">
                <option value="">Qualquer Ano</option>
                {anosDisponiveis.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            {/* Data Regua */}
            <div className="space-y-1.5 text-xs">
              <label className="text-neutral-500 font-bold">Desde</label>
              <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors text-neutral-300" />
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="text-neutral-500 font-bold">Até</label>
              <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 transition-colors text-neutral-300" />
            </div>

          </div>

          <div className="flex justify-between items-center pt-2">
            <button onClick={clearFilters} className="text-xs text-neutral-500 hover:text-white flex items-center gap-2 transition-colors">
              <X className="w-3.5 h-3.5" /> Limpar Filtros
            </button>
            <button onClick={applyFilters} className="bg-neutral-800 hover:bg-neutral-700 text-white px-8 py-2 rounded-xl text-sm font-bold border border-neutral-700 transition-all flex items-center gap-2">
              <Search className="w-4 h-4" /> Buscar no Histórico
            </button>
          </div>
        </div>

        {/* List (Cards) */}
        <div className="space-y-4">
           {ordens.map(os => (
              <div key={os.co_seq_ordem_servico} className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 hover:border-neutral-700 transition-colors shadow-xl group">
                 <div className="flex flex-col md:flex-row justify-between gap-4">
                    <div className="flex-1 space-y-3">
                       <div className="flex items-center gap-3">
                          <span className="text-xl font-black text-white tracking-tight">#{os.nu_chamado}</span>
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border uppercase tracking-wider
                             ${os.st_resolvido === 'S' ? 'bg-green-500/10 text-green-400 border-green-500/30' : 
                               os.st_resolvido === 'N' ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-blue-500/10 text-blue-400 border-blue-500/30'}`}>
                             {os.st_resolvido === 'S' ? 'Resolvido' : os.st_resolvido === 'N' ? 'Aberto' : 'Em Análise'}
                          </span>
                          <span className="text-xs text-neutral-500 bg-neutral-800 px-2 py-1 rounded border border-neutral-700">
                             {os.tipo?.ds_tipo_servico || 'Assistência Técnica'}
                          </span>
                       </div>

                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mt-1">
                          <div>
                             <p className="text-neutral-600 text-[10px] uppercase font-bold tracking-tighter">CLIENTE</p>
                             <p className="font-semibold text-neutral-300">{os.cliente?.no_razao_social || 'Desconhecido'}</p>
                          </div>
                          <div>
                             <p className="text-neutral-600 text-[10px] uppercase font-bold tracking-tighter">TÉCNICO</p>
                             <p className="font-semibold text-indigo-400/80">{os.tecnico?.pessoa?.no_pessoa || 'Não Atribuído'}</p>
                          </div>
                       </div>
                       
                       <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800/50 mt-2">
                          <p className="text-neutral-500 text-[10px] uppercase font-bold mb-2">Problema Relatado</p>
                          <p className="text-neutral-300 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                             {os.ds_problema || 'Nenhuma descrição fornecida.'}
                          </p>
                       </div>
                    </div>

                    <div className="w-full md:w-64 shrink-0 flex flex-col justify-between bg-neutral-950/50 rounded-xl p-5 border border-neutral-800/50 relative overflow-hidden">
                       <div className="space-y-4">
                          <div>
                             <div className="flex items-center gap-2 text-neutral-500 mb-1">
                                <Calendar className="w-3.5 h-3.5"/>
                                <span className="text-[10px] uppercase font-bold">Criação</span>
                             </div>
                             <p className="text-xs font-mono text-neutral-300">
                                {os.dt_inicio ? new Date(os.dt_inicio).toLocaleDateString("pt-BR") : "--/--/----"} 
                                {os.hr_inicio ? ` às ${os.hr_inicio}` : ""}
                             </p>
                          </div>
                          
                          {(os.dt_fechamento || os.st_resolvido === 'S') && (
                          <div className="animate-in fade-in slide-in-from-bottom-1 duration-500">
                             <div className="flex items-center gap-2 text-emerald-500 mb-1">
                                <CheckCircle2 className="w-3.5 h-3.5"/>
                                <span className="text-[10px] uppercase font-bold text-emerald-600">Finalizado</span>
                             </div>
                             <p className="text-xs font-mono text-emerald-400/90">
                                {os.dt_fechamento ? new Date(os.dt_fechamento).toLocaleDateString("pt-BR") : "Sim"}
                             </p>
                          </div>
                          )}
                       </div>

                       <div className="mt-4 pt-4 border-t border-neutral-800 flex justify-between items-center">
                          <Link href={`/chamados/${os.co_seq_ordem_servico}`} className="text-xs text-neutral-500 hover:text-white transition-colors underline underline-offset-4">Ver Detalhes</Link>
                          
                          <button 
                            onClick={() => handleDelete(os.co_seq_ordem_servico)}
                            disabled={isPending}
                            className="p-2 rounded-lg text-neutral-700 hover:text-red-500 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                            title="Excluir Definitivamente"
                          >
                             {isPending ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4"/>}
                          </button>
                       </div>
                    </div>
                 </div>
              </div>
           ))}

           {ordens.length === 0 && (
             <div className="py-20 text-center bg-neutral-900 rounded-2xl border border-neutral-800 border-dashed">
                 <ClipboardList className="w-16 h-16 text-neutral-800 mx-auto mb-4"/>
                 <p className="text-neutral-500 font-medium">Não foram encontradas O.S. com estes filtros.</p>
                 <button onClick={clearFilters} className="mt-4 text-indigo-400 text-sm hover:underline">Remover todos os filtros</button>
             </div>
           )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 pt-4">
             <button 
               onClick={() => handlePageChange(currentPage - 1)}
               disabled={currentPage === 1}
               className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-800 transition-colors"
             >
                <ChevronLeft className="w-5 h-5"/>
             </button>
             
             <span className="text-sm font-mono text-neutral-500">
                Página <span className="text-white font-bold">{currentPage}</span> de {totalPages}
             </span>

             <button 
               onClick={() => handlePageChange(currentPage + 1)}
               disabled={currentPage === totalPages}
               className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-800 transition-colors"
             >
                <ChevronRight className="w-5 h-5"/>
             </button>
          </div>
        )}

      </div>
    </div>
  );
}

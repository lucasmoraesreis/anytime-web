"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { Search, Calendar, Filter } from "lucide-react";

export function DashboardFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [status, setStatus] = useState(searchParams.get("status") || "all");
  const [dataInicio, setDataInicio] = useState(searchParams.get("dataInicio") || "");
  const [dataFim, setDataFim] = useState(searchParams.get("dataFim") || "");

  const applyFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (status && status !== "all") {
      params.set("status", status);
    } else {
      params.delete("status");
    }

    if (dataInicio) {
      params.set("dataInicio", dataInicio);
    } else {
      params.delete("dataInicio");
    }

    if (dataFim) {
      params.set("dataFim", dataFim);
    } else {
      params.delete("dataFim");
    }

    // Reset pagination when filters change
    params.delete("page");

    router.push(`?${params.toString()}`);
  }, [status, dataInicio, dataFim, searchParams, router]);

  const clearFilters = useCallback(() => {
    setStatus("all");
    setDataInicio("");
    setDataFim("");
    router.push("?");
  }, [router]);

  return (
    <div className="bg-card border border-border rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-4 items-end shadow-sm">
      <div className="flex-1 w-full flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" /> Status
        </label>
        <select 
          value={status} 
          onChange={e => setStatus(e.target.value)}
          className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="all">Todas as O.S.</option>
          <option value="N">Em Aberto</option>
          <option value="E">Em Análise</option>
          <option value="S">Fechadas / Resolvidas</option>
        </select>
      </div>

      <div className="flex-1 w-full flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
          <Calendar className="w-3.5 h-3.5" /> Data Início
        </label>
        <input 
          type="date" 
          value={dataInicio}
          onChange={e => setDataInicio(e.target.value)}
          className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="flex-1 w-full flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5 uppercase tracking-wider">
          <Calendar className="w-3.5 h-3.5" /> Data Fim
        </label>
        <input 
          type="date" 
          value={dataFim}
          onChange={e => setDataFim(e.target.value)}
          min={dataInicio}
          className="w-full bg-foreground/[0.03] border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="flex items-center gap-2 w-full md:w-auto">
        <button 
          onClick={applyFilters}
          className="flex-1 md:flex-none px-6 py-2.5 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold rounded-lg transition-colors flex items-center justify-center gap-2"
        >
          <Search className="w-4 h-4" /> Filtrar
        </button>
        {(status !== 'all' || dataInicio || dataFim) && (
          <button 
            onClick={clearFilters}
            className="px-4 py-2.5 text-muted-foreground hover:text-foreground hover:bg-foreground/[0.05] text-sm font-medium rounded-lg transition-colors"
          >
            Limpar
          </button>
        )}
      </div>
    </div>
  );
}

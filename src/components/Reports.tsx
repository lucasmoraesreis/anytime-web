'use client';

import { useState, useEffect } from "react";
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
import { RelatorioGeralClient } from "./RelatorioGeralClient";
import { Database } from "lucide-react";

interface ReportsProps {
  initialMode?: "completo" | "desempenho" | "clientes" | "problemas" | "km";
}

export function Reports({ initialMode = "completo" }: ReportsProps) {
  const [data, setData] = useState<any>(null);
  const [lookups, setLookups] = useState({ clientes: [], tecnicos: [], categorias: [], rotas: [], gasolina: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [r, c, t, cat, rotas, gas] = await Promise.all([
        getRelatorioGeral({ status: "all" }),
        getClientes(),
        getFuncionarios(),
        getCategorias(),
        getRotasReport(),
        getUltimaCotacaoGasolina()
      ]);
      
      setData(r);
      setLookups({
        clientes: c.success ? c.data : [],
        tecnicos: t.success ? t.data : [],
        categorias: cat.success ? cat.data : [],
        rotas: rotas.success ? rotas.data : [],
        gasolina: gas.success ? gas.data : null
      });
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh] opacity-50">
        <Database className="animate-pulse text-primary mb-4" size={48} />
        <p className="font-black uppercase tracking-[0.3em] text-[10px]">Portal Unificado: Sincronizando Métricas...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8">
      {/* We use a key based on initialMode to re-mount/reset modes if navigating within the same hub */}
      <RelatorioGeralClient 
        key={initialMode}
        initialData={data}
        clientes={lookups.clientes}
        tecnicos={lookups.tecnicos}
        categorias={lookups.categorias}
        initialRotas={lookups.rotas}
        ultimaGasolina={lookups.gasolina}
        // Force the mode passed from parent if needed, or it will use searchParams/default
      />
    </div>
  );
}
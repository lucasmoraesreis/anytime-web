"use client";

import { useState, useEffect } from "react";
import { Search, FileText, Square, User, Building2, Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { getServiceOrders } from "@/app/actions/os";
import { getOsStatusStyle } from "@/lib/os-status";

interface ServiceOrderManagementProps {
  mode?: 'open' | 'closed' | 'delete';
}

export function ServiceOrderManagement({ mode = 'open' }: ServiceOrderManagementProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [serviceOrders, setServiceOrders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getServiceOrders(mode).then(data => {
      setServiceOrders(data);
      setIsLoading(false);
    });
  }, [mode]);

  const filteredOrders = serviceOrders?.filter(o =>
    (o.nu_chamado?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (o.no_razao_social?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (o.no_pessoa_tecnico?.toLowerCase() || "").includes(searchTerm.toLowerCase()) ||
    (o.ds_problema?.toLowerCase() || "").includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="p-10 space-y-10 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase text-3d">
            {mode === 'closed' ? "O.S. Fechadas" : mode === 'delete' ? "Excluir O.S." : "O.S. em Aberto"}
          </h2>
          <p className="text-primary text-[10px] font-black uppercase tracking-[0.5em] mt-2 italic">
            DATA BINDING 1:1 - TB_ORDEM_SERVICO (SQLITE LOCAL)
          </p>
        </div>
      </div>

      <div className="glass-panel p-8 rounded-[40px] space-y-8 border-primary/10">
        <div className="relative max-w-lg">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Protocolo, Cliente ou Técnico..."
            className="modern-input w-full !pl-14"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="glass-panel rounded-[40px] overflow-hidden border-white/5 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.03] border-b border-white/5">
                <th className="px-4 py-6 w-6"></th>
                <th className="px-6 py-6 text-[10px] font-black text-primary uppercase tracking-[0.2em]">Protocolo</th>
                <th className="px-6 py-6 text-[10px] font-black text-primary uppercase tracking-[0.2em]">Status</th>
                <th className="px-6 py-6 text-[10px] font-black text-primary uppercase tracking-[0.2em]">Cliente / Técnico</th>
                <th className="px-6 py-6 text-[10px] font-black text-primary uppercase tracking-[0.2em]">Problema</th>
                <th className="px-6 py-6 text-[10px] font-black text-primary uppercase tracking-[0.2em]">Abertura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={6} className="py-24 text-center"><Loader2 className="animate-spin text-primary mx-auto" size={32} /></td></tr>
              ) : filteredOrders.length === 0 ? (
                <tr><td colSpan={6} className="py-24 text-center text-slate-500 uppercase font-black text-[11px] tracking-widest">Nenhuma OS encontrada no banco local</td></tr>
              ) : (
                filteredOrders.map(o => {
                  const style = getOsStatusStyle(o.st_resolvido);
                  return (
                    <tr
                      key={o.id}
                      className={cn(
                        "hover:bg-white/[0.05] transition-all cursor-pointer group",
                        style.row
                      )}
                      onClick={() => window.location.href = `/chamados/${o.id}`}
                    >
                      <td className="px-4 py-5">
                        <div className={cn("w-2.5 h-2.5 rounded-full", style.dot)} />
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-primary font-mono text-[13px] uppercase tracking-wider group-hover:text-white transition-colors">{o.nu_chamado || '---'}</p>
                        <p className="text-[9px] text-slate-500 font-bold uppercase">ID: #{o.co_seq_ordem_servico}</p>
                      </td>
                      <td className="px-6 py-5">
                        <span className={cn(
                          "text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border inline-flex items-center gap-1.5",
                          style.badge
                        )}>
                          {style.label}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2 text-white uppercase text-[12px] tracking-tight text-3d">
                            <Building2 size={12} className="text-primary" />
                            {o.no_razao_social}
                          </div>
                          <div className="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                            <User size={12} className="text-slate-500" />
                            {o.no_pessoa_tecnico}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <p className="text-[11px] text-slate-300 max-w-[200px] truncate" title={o.ds_problema}>
                          {o.ds_problema || '---'}
                        </p>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                          <Clock size={12} className="text-slate-500" />
                          {o.dt_inicio || '---'}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

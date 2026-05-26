'use client';

import { useState } from "react";
import { Loader2, Search, Plus, Edit, Building2 } from "lucide-react";
import { ClientDialog } from "./ClientDialog";
import { getClients } from "@/app/actions/clients";
import { useEffect } from "react";

export function ClientManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClient, setSelectedClient] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getClients().then(data => {
      setClients(data);
      setIsLoading(false);
    });
  }, []);

  const filteredData = clients.filter(c => {
    const term = searchTerm.toLowerCase();
    const name = (c.no_razao_social || "").toLowerCase();
    const docNum = (c.nu_cnpj || "").toLowerCase();
    return name.includes(term) || docNum.includes(term);
  });

  const handleEdit = (client: any) => {
    setSelectedClient(client);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setSelectedClient(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="p-10 space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase text-3d">Clientes / <span className="text-primary">Bases</span></h2>
          <p className="text-slate-500 text-[11px] font-black uppercase tracking-[0.4em]">ESPELHAMENTO TB_PESSOA_JURIDICA (SQL ORIGEM)</p>
        </div>
        <button className="modern-btn-primary h-14 px-8" onClick={handleAdd}>
          <Plus size={18} /> Novo Cliente
        </button>
      </div>

      <div className="glass-panel p-8 rounded-[40px] space-y-8">
        <div className="relative max-w-lg">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Buscar por no_razao_social ou nu_cnpj..." 
            className="modern-input w-full !pl-14"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/5">
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Razão Social (no_razao_social)</th>
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Documento (nu_cnpj)</th>
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Bairro (ds_bairro)</th>
                <th className="px-8 py-6 text-right text-[10px] font-black text-primary uppercase tracking-widest">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="text-center py-24">
                    <Loader2 className="animate-spin text-primary mx-auto" size={32} />
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-24 text-slate-600 font-black uppercase text-[11px] tracking-[0.3em]">Nenhum cliente sincronizado do SQL</td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <Building2 size={16} className="text-primary/40" />
                        <p className="text-[13px] text-white uppercase tracking-tight text-3d">{row.no_razao_social}</p>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-[11px] font-mono text-slate-400">{row.nu_cnpj || row.nu_cpf || '---'}</span>
                    </td>
                    <td className="px-8 py-6">
                      <p className="text-xs text-slate-300 uppercase font-bold tracking-widest">{row.ds_bairro || '--'}</p>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button onClick={() => handleEdit(row)} className="p-3 hover:bg-primary/10 text-primary rounded-xl transition-all border border-transparent hover:border-primary/20">
                          <Edit size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ClientDialog 
        isOpen={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        client={selectedClient} 
      />
    </div>
  );
}

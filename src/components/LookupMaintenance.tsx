'use client';

import { useState, useEffect } from "react";
import { Loader2, Search, Plus, Edit, Trash2 } from "lucide-react";

type LookupType = 'tipo_telefone' | 'tipo_servico' | 'tipo_funcionario' | 'perfil' | 'categoria_problema' | 'veiculo' | 'gasolina';

interface LookupMaintenanceProps {
  lookupType: LookupType;
  title: string;
}

const CONFIG: Record<LookupType, { idField: string; nameField: string; columns: string[] }> = {
  tipo_telefone: { idField: 'co_seq_tipo_telefone', nameField: 'ds_tipo_telefone', columns: ['Tipo de Telefone'] },
  tipo_servico: { idField: 'co_seq_tipo_servico', nameField: 'ds_tipo_servico', columns: ['Tipo de Serviço'] },
  tipo_funcionario: { idField: 'co_seq_tipo_funcionario', nameField: 'ds_tipo_funcionario', columns: ['Tipo de Funcionário'] },
  perfil: { idField: 'co_seq_perfil', nameField: 'ds_perfil', columns: ['Perfil'] },
  categoria_problema: { idField: 'co_seq_categoria_problema', nameField: 'ds_categoria_problema', columns: ['Categoria do Problema'] },
  veiculo: { idField: 'co_seq_veiculo', nameField: 'ds_modelo', columns: ['Modelo', 'Marca'] },
  gasolina: { idField: 'co_seq_gasolina', nameField: 'dt_gasolina', columns: ['Data', 'Valor'] },
};

export function LookupMaintenance({ lookupType, title }: LookupMaintenanceProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const cfg = CONFIG[lookupType];

  useEffect(() => {
    fetch(`/api/lookup/${lookupType}`)
      .then(r => r.json())
      .then(d => { setData(d.data || []); setIsLoading(false); })
      .catch(() => setIsLoading(false));
  }, [lookupType]);

  const filteredData = data.filter(item => {
    const term = searchTerm.toLowerCase();
    const name = String(item[cfg.nameField] || "").toLowerCase();
    return name.includes(term);
  });

  return (
    <div className="p-10 space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase text-3d">{title}</h2>
          <p className="text-primary text-[10px] font-black uppercase tracking-[0.5em] mt-2 italic">
            MANUTENÇÃO DE DADOS (SQLITE LOCAL)
          </p>
        </div>
        <button className="modern-btn-primary h-14 px-8">
          <Plus size={18} /> Novo
        </button>
      </div>

      <div className="glass-panel p-8 rounded-[40px] space-y-8">
        <div className="relative max-w-lg">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder={`Buscar ${title.toLowerCase()}...`}
            className="modern-input w-full !pl-14"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/5">
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">ID</th>
                {cfg.columns.map((col, i) => (
                  <th key={i} className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">{col}</th>
                ))}
                <th className="px-8 py-6 text-right text-[10px] font-black text-primary uppercase tracking-widest">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={cfg.columns.length + 2} className="text-center py-24"><Loader2 className="animate-spin text-primary mx-auto" size={32} /></td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan={cfg.columns.length + 2} className="text-center py-24 text-slate-600 font-black uppercase text-[11px] tracking-[0.3em]">Nenhum registro encontrado</td></tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row[cfg.idField]} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-8 py-5">
                      <span className="text-[11px] font-black text-slate-500 font-mono">#{row[cfg.idField]}</span>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-[13px] text-white uppercase tracking-tight text-3d font-bold">{row[cfg.nameField] || '—'}</p>
                    </td>
                    {lookupType === 'veiculo' && (
                      <td className="px-8 py-5">
                        <p className="text-xs text-slate-400">{row.ds_marca || '—'}</p>
                      </td>
                    )}
                    {lookupType === 'gasolina' && (
                      <td className="px-8 py-5">
                        <span className="text-sm font-mono text-primary font-bold">
                          {row.nu_valor ? `R$ ${Number(row.nu_valor).toFixed(2)}` : '—'}
                        </span>
                      </td>
                    )}
                    <td className="px-8 py-5 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button className="p-3 hover:bg-primary/10 text-primary rounded-xl transition-all border border-transparent hover:border-primary/20">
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
    </div>
  );
}

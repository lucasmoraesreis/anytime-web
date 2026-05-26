'use client';

import { useState, useEffect, useCallback } from "react";
import { Loader2, Search, Plus, Edit, Users, Briefcase, DollarSign, Car } from "lucide-react";
import { EmployeeDialog } from "./EmployeeDialog";
import { getEmployees } from "@/app/actions/employees";

export function EmployeeManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadEmployees = useCallback(() => {
    setIsLoading(true);
    getEmployees().then(data => {
      setEmployees(data);
      setIsLoading(false);
    });
  }, []);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);

  const filteredData = employees.filter(e => {
    const term = searchTerm.toLowerCase();
    const name = (e.pessoa?.no_pessoa || "").toLowerCase();
    return name.includes(term);
  });

  const handleEdit = (employee: any) => {
    setSelectedEmployee(employee);
    setIsDialogOpen(true);
  };

  const handleAdd = () => {
    setSelectedEmployee(null);
    setIsDialogOpen(true);
  };

  return (
    <div className="p-10 space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-4xl font-black text-white tracking-tighter uppercase text-3d">Corpo <span className="text-primary">Técnico</span></h2>
          <p className="text-slate-500 text-[11px] font-black uppercase tracking-[0.4em]">ESPELHAMENTO TB_FUNCIONARIO (NATIVO)</p>
        </div>
        <button className="modern-btn-primary h-14 px-8" onClick={handleAdd}>
          <Plus size={18} /> Novo Cadastro
        </button>
      </div>

      <div className="glass-panel p-8 rounded-[40px] space-y-8">
        <div className="relative max-w-lg">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Localizar no_pessoa..." 
            className="modern-input w-full !pl-14"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/[0.02] border-b border-white/5">
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Colaborador (no_pessoa)</th>
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Vínculo (tp_funcionario)</th>
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Salário (nu_salario_base)</th>
                <th className="px-8 py-6 text-[10px] font-black text-primary uppercase tracking-widest">Veículo Próprio</th>
                <th className="px-8 py-6 text-right text-[10px] font-black text-primary uppercase tracking-widest">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center py-24">
                    <Loader2 className="animate-spin text-primary mx-auto" size={32} />
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-24 text-slate-600 font-black uppercase text-[11px] tracking-[0.3em]">Nenhum colaborador encontrado na base local</td>
                </tr>
              ) : (
                filteredData.map((row) => (
                  <tr key={row.co_seq_funcionario} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center border border-primary/20">
                          <Users size={18} className="text-primary" />
                        </div>
                        <div>
                          <p className="text-[13px] text-white uppercase tracking-tight text-3d">{row.pessoa?.no_pessoa || 'SEM NOME'}</p>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">ID SQL: #{row.co_seq_funcionario}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <Briefcase size={14} className="text-slate-500" />
                        <span className="text-[11px] font-black text-slate-300 uppercase tracking-widest">
                          {row.tp_funcionario === 'E' ? 'Efetivo' : 'Externo'}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-primary">
                        <DollarSign size={14} />
                        <span className="text-sm font-bold tracking-widest">
                          {row.nu_salario_base ? `R$ ${row.nu_salario_base.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : "0,00"}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      {row.st_veiculo_proprio === "S" ? (
                        <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-lg border border-emerald-500/20 w-fit">
                          <Car size={14} />
                          <span className="text-[10px] font-black uppercase tracking-widest">{row.ds_modelo_veiculo_proprio || 'SIM'}</span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">—</span>
                      )}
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

      <EmployeeDialog 
        isOpen={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        employee={selectedEmployee}
        onSaved={loadEmployees}
      />
    </div>
  );
}

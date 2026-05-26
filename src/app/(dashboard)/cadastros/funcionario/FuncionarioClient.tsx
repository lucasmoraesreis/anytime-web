"use client";

import { useState, useTransition } from "react";
import { User, Plus, Pencil, Trash2, Search, Check, X, AlertCircle, Loader2, Car, Gauge } from "lucide-react";
import { useRouter } from "next/navigation";
import { createFuncionarioFull, updateFuncionarioFull, deleteFuncionario } from "@/app/actions/funcionario.actions";

interface TipoFuncionario {
  co_seq_tipo_funcionario: number;
  ds_tipo_funcionario: string;
}

interface Funcionario {
  co_seq_funcionario: number;
  tp_funcionario: string;
  st_ativo: string;
  co_tipo_funcionario: number | null;
  pessoa: {
    no_pessoa: string;
    nu_cpf: string | null;
    ds_email: string | null;
    usuarios?: { ds_login: string }[];
  };
  tipo: TipoFuncionario | null;
}

interface Props {
  funcionarios: Funcionario[];
  tiposFuncionario: TipoFuncionario[];
}

export function FuncionarioClient({ funcionarios, tiposFuncionario }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    no_pessoa: "",
    nu_cpf: "",
    ds_email: "",
    co_tipo_funcionario: "",
    tp_funcionario: "F",
    st_ativo: "S",
    st_veiculo_proprio: "N",
    ds_modelo_veiculo_proprio: "",
    nu_consumo_veiculo_proprio: "",
    ds_login: "",
    ds_senha: ""
  });

  const filtered = funcionarios.filter(
    (f) =>
      (f.pessoa?.no_pessoa || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.co_seq_funcionario.toString().includes(searchTerm)
  );

  async function handleDelete(id: number) {
    if (!confirm("Tem certeza que deseja excluir?")) return;
    setProcessingId(id);
    const res = await deleteFuncionario(id);
    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: "Excluído com sucesso." });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  function openCreate() {
    setEditingId(null);
    setFormData({
      no_pessoa: "",
      nu_cpf: "",
      ds_email: "",
      co_tipo_funcionario: "",
      tp_funcionario: "F",
      st_ativo: "S",
      st_veiculo_proprio: "N",
      ds_modelo_veiculo_proprio: "",
      nu_consumo_veiculo_proprio: "",
      ds_login: "",
      ds_senha: ""
    });
    setModalOpen(true);
  }

  function openEdit(f: Funcionario) {
    setEditingId(f.co_seq_funcionario);
    const user = f.pessoa?.usuarios?.[0];
    setFormData({
      no_pessoa: f.pessoa?.no_pessoa || "",
      nu_cpf: f.pessoa?.nu_cpf || "",
      ds_email: f.pessoa?.ds_email || "",
      co_tipo_funcionario: f.co_tipo_funcionario ? f.co_tipo_funcionario.toString() : "",
      tp_funcionario: f.tp_funcionario,
      st_ativo: f.st_ativo,
      st_veiculo_proprio: (f as any).st_veiculo_proprio || "N",
      ds_modelo_veiculo_proprio: (f as any).ds_modelo_veiculo_proprio || "",
      nu_consumo_veiculo_proprio: (f as any).nu_consumo_veiculo_proprio?.toString() || "",
      ds_login: user?.ds_login || "",
      ds_senha: "" // Keep empty on edit unless changing
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProcessingId(-1);
    
    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => fd.append(k, v));

    let res;
    if (editingId) {
      res = await updateFuncionarioFull(editingId, fd);
    } else {
      res = await createFuncionarioFull(fd);
    }

    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: editingId ? "Atualizado!" : "Criado!" });
      setModalOpen(false);
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[1100px] mx-auto space-y-6">
        
        {feedback && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right fade-in duration-300 ${
            feedback.type === "success" ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200" : "bg-red-950/90 border-red-700/50 text-red-200"
          }`}>
            <AlertCircle className="w-5 h-5 opacity-80" />
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <User className="w-7 h-7 text-indigo-400" />
              Funcionários / Equipe
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Equipe técnica ativa e inativa do sistema.
            </p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
             <div className="relative w-full md:w-64">
               <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
               <input
                 type="text"
                 placeholder="Pesquisar..."
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:ring-1 focus:ring-indigo-500/50 outline-none"
               />
             </div>
             
             <button
               onClick={openCreate}
               className="flex items-center justify-center gap-2 px-5 py-2 w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all whitespace-nowrap"
             >
               <Plus className="w-4 h-4" />
               Novo Integrante
             </button>
          </div>
        </div>

        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
             <table className="w-full text-left">
              <thead>
                <tr className="text-neutral-400 text-xs border-b border-neutral-700/50 bg-neutral-900 uppercase tracking-wider">
                  <th className="p-4 pl-6 font-semibold">ID</th>
                  <th className="p-4 font-semibold">Nome</th>
                  <th className="p-4 font-semibold">Usuário (Login)</th>
                  <th className="p-4 font-semibold">Cargo (Sistema)</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-700/30">
                {filtered.map((f: any) => (
                  <tr key={f.co_seq_funcionario} className="hover:bg-neutral-800/40 transition-colors group">
                    <td className="p-4 pl-6 font-mono text-xs text-neutral-500">{f.co_seq_funcionario}</td>
                    <td className="p-4 text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors">
                      {f.pessoa?.no_pessoa || 'N/A'}
                    </td>
                    <td className="p-4 text-sm text-neutral-400 font-mono italic">
                      {f.pessoa?.usuarios?.[0]?.ds_login || <span className="text-red-900 uppercase text-[10px] font-bold">Sem Acesso</span>}
                    </td>
                    <td className="p-4">
                      {f.tp_funcionario === 'A' 
                        ? <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-purple-500/10 text-purple-400 border-purple-500/20">Admin</span>
                        : <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-cyan-500/10 text-cyan-400 border-cyan-500/20">Funcionário</span>
                      }
                    </td>
                    <td className="p-4">
                      {f.st_ativo === 'S' 
                        ? <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-green-500/10 text-green-400 border-green-500/20">Ativo</span>
                        : <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-red-500/10 text-red-400 border-red-500/20">Inativo</span>
                      }
                    </td>
                    <td className="p-4 text-center">
                       <div className="flex items-center justify-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                         <button 
                           onClick={() => openEdit(f)}
                           className="p-2 hover:bg-amber-400/10 text-neutral-400 hover:text-amber-400 rounded-lg transition-colors"
                         >
                           <Pencil className="w-4 h-4" />
                         </button>
                         <button 
                           onClick={() => handleDelete(f.co_seq_funcionario)}
                           disabled={processingId === f.co_seq_funcionario}
                           className="p-2 hover:bg-red-400/10 text-neutral-400 hover:text-red-400 rounded-lg transition-colors disabled:opacity-50"
                         >
                           {processingId === f.co_seq_funcionario ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4" />}
                         </button>
                       </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={6} className="p-10 text-center text-neutral-500 text-sm">Nenhum funcionário encontrado.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
             <div className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar">
                <form onSubmit={handleSubmit}>
                   <div className="p-5 border-b border-neutral-800 flex justify-between items-center bg-neutral-950/50">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                         <User className="text-indigo-400 w-5 h-5"/>
                         {editingId ? "Editar Funcionário" : "Novo Funcionário"}
                      </h3>
                      <button type="button" onClick={() => setModalOpen(false)} className="text-neutral-500 hover:text-white">
                         <X className="w-5 h-5"/>
                      </button>
                   </div>
                   
                   <div className="p-5 space-y-4">
                      {/* DADOS PESSOAIS */}
                      <div>
                         <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Nome Completo</label>
                         <input autoFocus required value={formData.no_pessoa} onChange={e => setFormData({...formData, no_pessoa: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">CPF</label>
                            <input value={formData.nu_cpf} onChange={e => setFormData({...formData, nu_cpf: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all" />
                         </div>
                         <div>
                            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">E-mail</label>
                            <input type="email" value={formData.ds_email} onChange={e => setFormData({...formData, ds_email: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all" />
                         </div>
                      </div>

                      {/* ACESSO AO SISTEMA */}
                      <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-4 space-y-3">
                        <div className="flex items-center gap-2 text-indigo-400 mb-1">
                          <Plus className="w-3 h-3" />
                          <h4 className="text-[10px] font-bold uppercase tracking-widest">Credenciais de Acesso</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <div>
                              <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Usuário (Login)</label>
                              <input 
                                required 
                                value={formData.ds_login} 
                                onChange={e => setFormData({...formData, ds_login: e.target.value})} 
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all font-mono text-sm" 
                              />
                           </div>
                           <div>
                              <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">
                                Senha {editingId && <span className="text-[8px] opacity-50">(Vazio para não alterar)</span>}
                              </label>
                              <input 
                                type="password" 
                                required={!editingId}
                                value={formData.ds_senha} 
                                onChange={e => setFormData({...formData, ds_senha: e.target.value})} 
                                className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all" 
                              />
                           </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                           <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Tipo Técnico</label>
                           <select value={formData.co_tipo_funcionario} onChange={e => setFormData({...formData, co_tipo_funcionario: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all">
                              <option value="">Selecione...</option>
                              {tiposFuncionario.map(t => (
                                <option key={t.co_seq_tipo_funcionario} value={t.co_seq_tipo_funcionario}>{t.ds_tipo_funcionario}</option>
                              ))}
                           </select>
                        </div>
                        <div>
                           <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Cargo (Sistema)</label>
                           <select value={formData.tp_funcionario} onChange={e => setFormData({...formData, tp_funcionario: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all">
                              <option value="F">Funcionário</option>
                              <option value="A">Administrador</option>
                           </select>
                        </div>
                      </div>

                      <div>
                         <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest px-1">Status</label>
                         <select value={formData.st_ativo} onChange={e => setFormData({...formData, st_ativo: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-indigo-500 transition-all">
                            <option value="S">Ativo</option>
                            <option value="N">Inativo</option>
                         </select>
                      </div>

                      {/* VEÍCULO PRÓPRIO */}
                      <div className="border-t border-neutral-800 pt-4 mt-2">
                        <label className="text-[10px] font-black text-emerald-400 uppercase flex items-center gap-2 tracking-widest">
                          <Car className="w-4 h-4" /> Veículo Próprio
                        </label>
                        <div className="mt-2">
                          <select 
                            value={formData.st_veiculo_proprio} 
                            onChange={e => setFormData({...formData, st_veiculo_proprio: e.target.value})} 
                            className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-white outline-none focus:border-emerald-500"
                          >
                            <option value="N">Não possui</option>
                            <option value="S">Sim, possui veículo próprio</option>
                          </select>
                        </div>
                      </div>

                      {formData.st_veiculo_proprio === "S" && (
                        <div className="grid grid-cols-2 gap-4 animate-in fade-in duration-300">
                          <div>
                            <label className="text-[10px] font-bold text-emerald-400/50 uppercase flex items-center gap-1">
                              Modelo
                            </label>
                            <input 
                              value={formData.ds_modelo_veiculo_proprio} 
                              onChange={e => setFormData({...formData, ds_modelo_veiculo_proprio: e.target.value})} 
                              placeholder="Honda Civic..."
                              className="w-full bg-neutral-950 border border-emerald-700/30 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-emerald-500" 
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-emerald-400/50 uppercase flex items-center gap-1">
                              Consumo (Km/L)
                            </label>
                            <input 
                              type="number" 
                              step="0.1"
                              value={formData.nu_consumo_veiculo_proprio} 
                              onChange={e => setFormData({...formData, nu_consumo_veiculo_proprio: e.target.value})} 
                              placeholder="12.5"
                              className="w-full bg-neutral-950 border border-emerald-700/30 rounded-lg px-3 py-2 text-white outline-none mt-1 focus:border-emerald-500" 
                            />
                          </div>
                        </div>
                      )}
                   </div>

                   <div className="p-5 border-t border-neutral-800 flex justify-end gap-3 bg-neutral-950/50">
                      <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-700 transition-colors text-sm font-bold uppercase tracking-widest">Cancelar</button>
                      <button type="submit" disabled={processingId === -1} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-2 transition-all text-sm font-bold uppercase tracking-widest">
                         {processingId === -1 ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4"/>}
                         Salvar
                      </button>
                   </div>
                </form>
             </div>
          </div>
        )}

      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #000;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #312e81;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}

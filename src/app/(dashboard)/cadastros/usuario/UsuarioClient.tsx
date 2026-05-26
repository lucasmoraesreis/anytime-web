"use client";

import { useState, useTransition } from "react";
import { User, Plus, Pencil, Trash2, Search, Check, X, AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createUsuario, updateUsuario, deleteUsuario } from "@/app/actions/usuario.actions";

interface PessoaJuridica {
  co_seq_pessoa_juridica: number;
  no_razao_social: string;
  no_fantasia: string | null;
}

interface EmpresaVinculo {
  pessoa_juridica: PessoaJuridica;
}

interface Usuario {
  co_seq_usuario: number;
  ds_login: string;
  st_ativo: string;
  pessoa: {
    no_pessoa: string;
    nu_cpf: string | null;
    ds_email: string | null;
  };
  empresas: EmpresaVinculo[];
}

interface Props {
  usuarios: Usuario[];
  todasEmpresas: PessoaJuridica[];
}

export function UsuarioClient({ usuarios, todasEmpresas }: Props) {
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
    ds_login: "",
    ds_senha: "",
    st_ativo: "S",
  });
  const [selectedEmpresas, setSelectedEmpresas] = useState<number[]>([]);

  const filtered = usuarios.filter(
    (u) =>
      (u.pessoa?.no_pessoa || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.ds_login.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.co_seq_usuario.toString().includes(searchTerm)
  );

  async function handleDelete(id: number) {
    if (!confirm("Tem certeza que deseja excluir este usuário? (O histórico pode ser afetado, recomenda-se INATIVAR)")) return;
    setProcessingId(id);
    const res = await deleteUsuario(id);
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
      ds_login: "",
      ds_senha: "",
      st_ativo: "S"
    });
    setSelectedEmpresas([]);
    setModalOpen(true);
  }

  function openEdit(u: Usuario) {
    setEditingId(u.co_seq_usuario);
    setFormData({
      no_pessoa: u.pessoa?.no_pessoa || "",
      nu_cpf: u.pessoa?.nu_cpf || "",
      ds_email: u.pessoa?.ds_email || "",
      ds_login: u.ds_login,
      ds_senha: "", // leave empty to not change
      st_ativo: u.st_ativo
    });
    setSelectedEmpresas(u.empresas.map(e => e.pessoa_juridica.co_seq_pessoa_juridica));
    setModalOpen(true);
  }

  function toggleEmpresa(id: number) {
    setSelectedEmpresas(prev => prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId && !formData.ds_senha) {
      setFeedback({ type: "error", message: "A senha é obrigatória para novos usuários." });
      setTimeout(() => setFeedback(null), 4000);
      return;
    }

    setProcessingId(-1);
    
    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => fd.append(k, v));
    fd.append("empresas", selectedEmpresas.join(','));

    let res;
    if (editingId) {
      res = await updateUsuario(editingId, fd);
    } else {
      res = await createUsuario(fd);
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
      <div className="max-w-[1200px] mx-auto space-y-6">
        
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
              Usuários do Sistema
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Controle de acesso e permissões e vínculo para visualização de empresas do cliente.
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
               Novo Usuário
             </button>
          </div>
        </div>

        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
             <table className="w-full text-left">
              <thead>
                <tr className="text-neutral-400 text-xs border-b border-neutral-700/50 bg-neutral-900 uppercase tracking-wider">
                  <th className="p-4 pl-6 font-semibold">ID</th>
                  <th className="p-4 font-semibold">Login</th>
                  <th className="p-4 font-semibold">Nome (Pessoa)</th>
                  <th className="p-4 font-semibold">Status</th>
                  <th className="p-4 font-semibold">Empresas Visíveis</th>
                  <th className="p-4 font-semibold text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-700/30">
                {filtered.map((u) => (
                  <tr key={u.co_seq_usuario} className="hover:bg-neutral-800/40 transition-colors group">
                    <td className="p-4 pl-6 font-mono text-xs text-neutral-500">{u.co_seq_usuario}</td>
                    <td className="p-4 text-sm font-semibold text-white group-hover:text-indigo-400 transition-colors">{u.ds_login}</td>
                    <td className="p-4 text-sm text-neutral-300">{u.pessoa?.no_pessoa || '—'}</td>
                    <td className="p-4">
                      {u.st_ativo === 'S' 
                        ? <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-green-500/10 text-green-400 border-green-500/20">Ativo</span>
                        : <span className="px-2.5 py-1 rounded-full text-xs font-bold border bg-red-500/10 text-red-400 border-red-500/20">Inativo</span>
                      }
                    </td>
                    <td className="p-4 text-xs text-neutral-500 line-clamp-2 max-w-xs" title={u.empresas?.map((e) => e.pessoa_juridica?.no_fantasia || e.pessoa_juridica?.no_razao_social).join(', ')}>
                      {u.empresas?.length ? u.empresas.map((e) => e.pessoa_juridica?.no_fantasia || e.pessoa_juridica?.no_razao_social).join(', ') : 'Nenhuma (Admins veem tudo ou Restrito a Padrão)'}
                    </td>
                    <td className="p-4 text-center">
                       <div className="flex items-center justify-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                         <button 
                           onClick={() => openEdit(u)}
                           className="p-2 hover:bg-amber-400/10 text-neutral-400 hover:text-amber-400 rounded-lg transition-colors"
                         >
                           <Pencil className="w-4 h-4" />
                         </button>
                         <button 
                           onClick={() => handleDelete(u.co_seq_usuario)}
                           disabled={processingId === u.co_seq_usuario}
                           className="p-2 hover:bg-red-400/10 text-neutral-400 hover:text-red-400 rounded-lg transition-colors disabled:opacity-50"
                         >
                           {processingId === u.co_seq_usuario ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4" />}
                         </button>
                       </div>
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr><td colSpan={6} className="p-10 text-center text-neutral-500 text-sm">Nenhum usuário encontrado.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
             <div className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-5 border-b border-neutral-800 flex justify-between items-center bg-neutral-950/50 shrink-0">
                   <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <User className="text-indigo-400 w-5 h-5"/>
                      {editingId ? "Editar Usuário" : "Novo Usuário"}
                   </h3>
                   <button type="button" onClick={() => setModalOpen(false)} className="text-neutral-500 hover:text-white">
                      <X className="w-5 h-5"/>
                   </button>
                </div>
                
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
                   <div className="p-5 space-y-4">
                      {/* Dados Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div>
                            <label className="text-xs font-semibold text-neutral-400 uppercase">Nome Completo (Pessoa)</label>
                            <input autoFocus required value={formData.no_pessoa} onChange={e => setFormData({...formData, no_pessoa: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" />
                         </div>
                         <div>
                            <label className="text-xs font-semibold text-neutral-400 uppercase">E-mail</label>
                            <input type="email" value={formData.ds_email} onChange={e => setFormData({...formData, ds_email: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" />
                         </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                         <div>
                            <label className="text-xs font-semibold text-neutral-400 uppercase">Cpf</label>
                            <input value={formData.nu_cpf} onChange={e => setFormData({...formData, nu_cpf: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" />
                         </div>
                         <div>
                            <label className="text-xs font-semibold text-neutral-400 uppercase">Login de Acesso *</label>
                            <input required value={formData.ds_login} onChange={e => setFormData({...formData, ds_login: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded px-3 py-2 text-white outline-none mt-1" />
                         </div>
                         <div>
                            <label className="text-xs font-semibold text-neutral-400 uppercase">Senha {editingId ? "(Deixe em branco para manter)" : "*"}</label>
                            <input type="password" value={formData.ds_senha} onChange={e => setFormData({...formData, ds_senha: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded px-3 py-2 text-white outline-none mt-1" />
                         </div>
                      </div>

                      <div>
                         <label className="text-xs font-semibold text-neutral-400 uppercase">Status</label>
                         <select value={formData.st_ativo} onChange={e => setFormData({...formData, st_ativo: e.target.value})} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1">
                            <option value="S">Ativo</option>
                            <option value="N">Inativo</option>
                         </select>
                      </div>

                      <hr className="border-neutral-800 my-2" />

                      {/* Empresas */}
                      <div>
                         <label className="text-xs font-semibold text-neutral-400 uppercase block mb-2">Vínculo com Empresas (Clientes)</label>
                         <p className="text-xs text-neutral-500 mb-3 hover:text-white transition-colors cursor-help" title="Caso não marque nada, o usuário pode ter restrições de visualização em alguns relatórios dependendo das regras do painel.">
                           Selecione as entidades a que este usuário possui permissão de leitura primária:
                         </p>
                         <div className="max-h-48 overflow-y-auto border border-neutral-800 rounded bg-neutral-950/30 p-2 space-y-1">
                            {todasEmpresas.map(emp => (
                               <label key={emp.co_seq_pessoa_juridica} className="flex items-center gap-3 p-2 hover:bg-neutral-800/50 rounded cursor-pointer transition-colors">
                                  <input 
                                    type="checkbox"
                                    checked={selectedEmpresas.includes(emp.co_seq_pessoa_juridica)}
                                    onChange={() => toggleEmpresa(emp.co_seq_pessoa_juridica)}
                                    className="accent-indigo-500 w-4 h-4"
                                  />
                                  <span className="text-sm text-neutral-200">
                                    <span className="font-mono text-xs text-neutral-500 mr-2">#{emp.co_seq_pessoa_juridica}</span>
                                    {emp.no_fantasia || emp.no_razao_social}
                                  </span>
                               </label>
                            ))}
                         </div>
                      </div>
                   </div>

                   <div className="p-5 border-t border-neutral-800 flex justify-end gap-3 bg-neutral-950/50 mt-auto shrink-0">
                      <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-white rounded">Cancelar</button>
                      <button type="submit" disabled={processingId === -1} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded flex items-center gap-2 disabled:opacity-50">
                         {processingId === -1 ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4"/>}
                         Salvar
                      </button>
                   </div>
                </form>
             </div>
          </div>
        )}

      </div>
    </div>
  );
}

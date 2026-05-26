"use client";

import { useState, useTransition } from "react";
import {
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
  Wrench,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createTipoServico,
  updateTipoServico,
  deleteTipoServico,
  getOrdensServicoByTipoId
} from "@/app/actions/tipo-servico.actions";

interface TipoServico {
  co_seq_tipo_servico: number;
  ds_tipo_servico: string;
  _count?: {
    ordens_servico: number;
  };
}

interface Props {
  tipos: TipoServico[];
}

export function TipoServicoClient({ tipos }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  const [isCreating, setIsCreating] = useState(false);
  const [creatingName, setCreatingName] = useState("");

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [osModalOpen, setOsModalOpen] = useState(false);
  const [osList, setOsList] = useState<any[]>([]);
  const [osLoading, setOsLoading] = useState(false);
  const [osModalTitle, setOsModalTitle] = useState("");

  async function handleViewOS(tipo: TipoServico) {
    const countOS = tipo._count?.ordens_servico || 0;
    if (countOS === 0) return;
    
    setOsModalTitle(tipo.ds_tipo_servico);
    setOsModalOpen(true);
    setOsLoading(true);
    setOsList([]);
    
    const res = await getOrdensServicoByTipoId(tipo.co_seq_tipo_servico);
    if (res.success && res.data) {
      setOsList(res.data);
    }
    setOsLoading(false);
  }

  function openEdit(tipo: TipoServico) {
    setEditingId(tipo.co_seq_tipo_servico);
    setEditingName(tipo.ds_tipo_servico);
  }

  function closeEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit() {
    if (!editingId || !editingName.trim()) return;
    setSaving(true);
    
    const res = await updateTipoServico(editingId, editingName);
    setSaving(false);
    
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo de serviço atualizado!" });
      closeEdit();
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleCreate() {
    if (!creatingName.trim()) return;
    setSaving(true);
    
    const res = await createTipoServico(creatingName);
    setSaving(false);
    
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo de serviço criado com sucesso!" });
      setIsCreating(false);
      setCreatingName("");
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleDelete(id: number) {
    setSaving(true);
    const res = await deleteTipoServico(id);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo de serviço excluído." });
      setDeleteConfirm(null);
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
          <div
            className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right fade-in duration-300 ${
              feedback.type === "success"
                ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200"
                : "bg-red-950/90 border-red-700/50 text-red-200"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-red-400" />
            )}
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Wrench className="w-7 h-7 text-indigo-400" />
              Tipos de Serviço
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Catálogo de serviços oferecidos e categorias de O.S.
            </p>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Novo Serviço
          </button>
        </div>

        {isCreating && (
          <div className="bg-neutral-800/40 border border-indigo-500/30 rounded-xl p-5 animate-in fade-in zoom-in-95">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-400" /> Criar Novo Serviço
            </h3>
            <div className="flex gap-3">
              <input
                type="text"
                autoFocus
                placeholder="Ex: Formatação, Instalação de Servidor..."
                value={creatingName}
                onChange={(e) => setCreatingName(e.target.value)}
                className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2 text-sm text-white focus:ring-1 focus:ring-indigo-500/50 outline-none"
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <button
                onClick={() => setIsCreating(false)}
                className="px-4 py-2 text-sm bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={saving || !creatingName.trim()}
                className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar"}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tipos.map((t) => {
            const countOS = t._count?.ordens_servico || 0;
            const isEditing = editingId === t.co_seq_tipo_servico;

            if (isEditing) {
              return (
                <div
                  key={t.co_seq_tipo_servico}
                  className="bg-neutral-900 border-2 border-indigo-500/50 rounded-xl p-5 shadow-xl shadow-black/50 relative"
                >
                  <button
                    onClick={closeEdit}
                    className="absolute top-4 right-4 text-neutral-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-widest mb-1.5">
                    Nome do Serviço
                  </label>
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveEdit()}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-indigo-500/50 outline-none mb-5"
                  />

                  <button
                    onClick={handleSaveEdit}
                    disabled={saving || !editingName.trim()}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                    Salvar Alterações
                  </button>
                </div>
              );
            }

            return (
              <div
                key={t.co_seq_tipo_servico}
                className="bg-neutral-800/30 border border-neutral-700/50 rounded-xl p-5 hover:bg-neutral-800/60 hover:border-indigo-500/30 transition-all group relative flex flex-col"
              >
                <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(t)}
                    className="p-1.5 text-neutral-400 hover:text-indigo-400 hover:bg-indigo-400/10 rounded-md transition-colors"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {deleteConfirm === t.co_seq_tipo_servico ? (
                    <div className="flex gap-1 animate-in slide-in-from-right-2">
                       <button
                         onClick={() => handleDelete(t.co_seq_tipo_servico)}
                         className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
                       >
                         {saving ? <Loader2 className="w-3 h-3 animate-spin"/> : "Sim"}
                       </button>
                       <button
                         onClick={() => setDeleteConfirm(null)}
                         className="px-2 py-1 text-xs bg-neutral-600 text-white rounded hover:bg-neutral-500"
                       >
                         Não
                       </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(t.co_seq_tipo_servico)}
                      className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 mb-4 pr-16">
                  <div className="w-10 h-10 rounded-lg bg-neutral-800 border border-neutral-700/50 flex flex-col items-center justify-center font-mono text-xs text-neutral-500 shrink-0">
                    <span className="text-[10px] uppercase text-neutral-600 leadnig-none">ID</span>
                    <span className="text-white font-semibold">{t.co_seq_tipo_servico}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {t.ds_tipo_servico}
                    </h3>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-neutral-700/30">
                  <div className="flex items-center justify-between">
                    <button 
                      onClick={() => handleViewOS(t)}
                      disabled={countOS === 0}
                      className={`text-xs flex items-center gap-1.5 transition-all text-left group/badge ${countOS > 0 ? "hover:text-indigo-300 text-indigo-400 py-1" : "text-neutral-500 cursor-not-allowed"}`}
                    >
                      <div className={`w-2 h-2 rounded-full ${countOS > 0 ? 'bg-indigo-500 group-hover/badge:bg-indigo-400 shadow-[0_0_8px_rgba(99,102,241,0.5)]' : 'bg-neutral-700'}`} />
                      <span className={countOS > 0 ? "underline underline-offset-4 decoration-indigo-500/30 group-hover/badge:decoration-indigo-400" : ""}>
                         {countOS} {countOS === 1 ? 'O.S. vinculada' : 'O.S. vinculadas'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {tipos.length === 0 && !isCreating && (
            <div className="col-span-full py-16 flex border border-dashed border-neutral-700 rounded-xl justify-center items-center text-neutral-500">
              Nenhum serviço cadastrado.
            </div>
          )}
        </div>
      </div>

      {/* MODAL DE LISTAGEM DE O.S */}
      {osModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-neutral-900 border border-neutral-700/50 rounded-xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col zoom-in-95 animate-in">
            <div className="flex items-center justify-between p-5 border-b border-neutral-800">
              <div>
                <h3 className="text-lg font-bold text-white leading-tight">O.S. Vinculadas</h3>
                <p className="text-sm text-neutral-400">{osModalTitle}</p>
              </div>
              <button onClick={() => setOsModalOpen(false)} className="p-2 text-neutral-500 hover:text-white bg-neutral-800/50 hover:bg-neutral-800 rounded-lg transition-colors">
                <X className="w-5 h-5"/>
              </button>
            </div>
            <div className="p-5 flex-1 overflow-y-auto custom-scrollbar">
              {osLoading ? (
                <div className="flex flex-col items-center justify-center h-40 text-neutral-500 gap-3">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-500"/>
                  <p className="text-sm">Buscando histórico...</p>
                </div>
              ) : osList.length === 0 ? (
                <div className="text-center text-neutral-500 py-10 text-sm">
                  Nenhuma ordem de serviço foi encontrada no histórico recente.
                </div>
              ) : (
                <div className="space-y-3">
                  {osList.map((os) => (
                    <a 
                      href={`#`} 
                      key={os.co_seq_ordem_servico} 
                      className="flex items-start justify-between p-4 bg-neutral-800/40 hover:bg-neutral-800 border border-neutral-700/50 hover:border-indigo-500/40 rounded-lg transition-all group block focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                      title="Abrir detalhes desta Ordem de Serviço (Em Breve)"
                    >
                      <div className="flex-1 mr-4">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">
                            O.S. #{os.co_seq_ordem_servico}
                          </span>
                          {os.nu_chamado && (
                            <span className="text-[11px] font-medium bg-neutral-700 text-neutral-300 px-2 py-0.5 rounded">
                              Chamado: {os.nu_chamado}
                            </span>
                          )}
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${os.st_resolvido === 'S' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                            {os.st_resolvido === 'S' ? 'Resolvido' : 'Pendente'}
                          </span>
                        </div>
                        <p className="text-sm text-neutral-400 line-clamp-2 leading-relaxed">
                          {os.ds_problema || "Sem descrição."}
                        </p>
                      </div>
                      <div className="text-xs text-neutral-500 whitespace-nowrap mt-1">
                        {os.dt_inicio ? new Date(os.dt_inicio).toLocaleDateString('pt-BR') : ''}
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
            {!osLoading && osList.length >= 200 && (
              <div className="p-3 text-center text-xs text-neutral-500 border-t border-neutral-800/50 bg-neutral-900">
                Mostrando os 200 registros mais recentes. O histórico de <b>{osModalTitle}</b> pode conter mais resultados no painel principal.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

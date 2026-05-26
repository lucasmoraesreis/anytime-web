"use client";

import { useState, useTransition } from "react";
import {
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
  Phone,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createTipoTelefone,
  updateTipoTelefone,
  deleteTipoTelefone,
} from "@/app/actions/system.actions";

interface TipoTelefone {
  co_seq_tipo_telefone: number;
  ds_tipo_telefone: string;
}

interface Props {
  tipos: TipoTelefone[];
}

export function TipoTelefoneClient({ tipos }: Props) {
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

  function openEdit(tipo: TipoTelefone) {
    setEditingId(tipo.co_seq_tipo_telefone);
    setEditingName(tipo.ds_tipo_telefone);
  }

  function closeEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit() {
    if (!editingId || !editingName.trim()) return;
    setSaving(true);
    
    const res = await updateTipoTelefone(editingId, editingName);
    setSaving(false);
    
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo de telefone atualizado!" });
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
    
    const formData = new FormData();
    formData.append("ds_tipo_telefone", creatingName);
    const res = await createTipoTelefone(formData);
    
    setSaving(false);
    
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo de telefone criado com sucesso!" });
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
    const res = await deleteTipoTelefone(id);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo de telefone excluído." });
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
              <Phone className="w-7 h-7 text-indigo-400" />
              Tipos de Telefone
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Celular, Fixo, Comercial, etc.
            </p>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Novo Tipo
          </button>
        </div>

        {isCreating && (
          <div className="bg-neutral-800/40 border border-indigo-500/30 rounded-xl p-5 animate-in fade-in zoom-in-95">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-400" /> Criar Novo Tipo de Telefone
            </h3>
            <div className="flex gap-3">
              <input
                type="text"
                autoFocus
                placeholder="Ex: Comercial Principal"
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
            const isEditing = editingId === t.co_seq_tipo_telefone;

            if (isEditing) {
              return (
                <div
                  key={t.co_seq_tipo_telefone}
                  className="bg-neutral-900 border-2 border-indigo-500/50 rounded-xl p-5 shadow-xl shadow-black/50 relative"
                >
                  <button
                    onClick={closeEdit}
                    className="absolute top-4 right-4 text-neutral-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-widest mb-1.5">
                    Nome do Tipo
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
                key={t.co_seq_tipo_telefone}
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
                  {deleteConfirm === t.co_seq_tipo_telefone ? (
                    <div className="flex gap-1 animate-in slide-in-from-right-2">
                       <button
                         onClick={() => handleDelete(t.co_seq_tipo_telefone)}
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
                      onClick={() => setDeleteConfirm(t.co_seq_tipo_telefone)}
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
                    <span className="text-white font-semibold">{t.co_seq_tipo_telefone}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {t.ds_tipo_telefone}
                    </h3>
                  </div>
                </div>
              </div>
            );
          })}

          {tipos.length === 0 && !isCreating && (
            <div className="col-span-full py-16 flex border border-dashed border-neutral-700 rounded-xl justify-center items-center text-neutral-500">
              Nenhum tipo cadastrado.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

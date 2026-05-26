"use client";

import { useState, useTransition } from "react";
import {
  Pencil,
  Plus,
  Trash2,
  X,
  Check,
  Shield,
  Loader2,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  updateTipoFuncionarioPermissions,
  deleteTipoFuncionario,
  createTipoFuncionario,
} from "@/app/actions/permissions.actions";

interface Permissao {
  co_seq_permissao: number;
  ds_modulo: string;
  st_acesso: string; // "S" ou "N"
}

interface TipoFuncionario {
  co_seq_tipo_funcionario: number;
  ds_tipo_funcionario: string;
  permissoes: Permissao[];
}

interface Props {
  tipos: TipoFuncionario[];
}

interface ModuleGroup {
  parent: string;
  children: string[];
}

const MODULES_TREE: ModuleGroup[] = [
  { parent: "MEUS DADOS", children: ["Dados Pessoais", "Alterar Senha"] },
  { parent: "CLIENTES", children: ["Pessoa Jurídica", "Pessoa Física"] },
  { parent: "MANUTENÇÃO", children: ["Tipo de Telefone", "Tipo de Funcionário", "Tipo de Serviço", "Problema", "Fornecedor", "Veículo", "Gasolina"] },
  { parent: "ROTAS", children: ["Gerenciar Rotas", "Relatório de KM"] },
  { parent: "CONTROLE DE O.S.", children: ["O.S. Preenchidas", "Nova O.S.", "Relatório de Atendimentos", "O.S. Excluídas"] },
  { parent: "FUNCIONÁRIOS", children: ["Lista de Funcionário", "Novo Cadastro"] },
  { parent: "RELATÓRIOS", children: ["Relatório Funcionário", "Custo Geral", "Custo por Técnico", "Custo Cliente", "Agenda", "Gerencial", "Visão Geral"] },
];

// Flatten all module keys for save/load
const ALL_MODULE_KEYS = MODULES_TREE.flatMap(g => [g.parent, ...g.children]);

export function TipoFuncionarioClient({ tipos }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingPerms, setEditingPerms] = useState<Record<string, boolean>>({});

  const [isCreating, setIsCreating] = useState(false);
  const [creatingName, setCreatingName] = useState("");

  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  function openEdit(tipo: TipoFuncionario) {
    setEditingId(tipo.co_seq_tipo_funcionario);
    setEditingName(tipo.ds_tipo_funcionario);
    const permsMap = ALL_MODULE_KEYS.reduce((acc, mod) => {
      const p = tipo.permissoes.find((xp) => xp.ds_modulo === mod);
      acc[mod] = p ? p.st_acesso === "S" : false;
      return acc;
    }, {} as Record<string, boolean>);
    setEditingPerms(permsMap);
  }

  function closeEdit() {
    setEditingId(null);
  }

  async function handleSaveEdit() {
    if (!editingId || !editingName.trim()) return;
    setSaving(true);
    const permsToSend = ALL_MODULE_KEYS.map((m) => ({
      ds_modulo: m,
      st_acesso: editingPerms[m] ? "S" : "N",
    }));

    const res = await updateTipoFuncionarioPermissions(
      editingId,
      editingName,
      permsToSend
    );
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Perfil atualizado!" });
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
    const res = await createTipoFuncionario(creatingName);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo criado com sucesso!" });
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
    const res = await deleteTipoFuncionario(id);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Tipo excluído." });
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
              <Shield className="w-7 h-7 text-indigo-400" />
              Perfis de Acesso e Tipos
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Gerencie os tipos de funcionários e configure os níveis de permissão em lote.
            </p>
          </div>
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Novo Perfil
          </button>
        </div>

        {isCreating && (
          <div className="bg-neutral-800/40 border border-indigo-500/30 rounded-xl p-5 animate-in fade-in zoom-in-95">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-400" /> Criar Novo Perfil
            </h3>
            <div className="flex gap-3">
              <input
                type="text"
                autoFocus
                placeholder="Ex: Desenvolvedor Júnior"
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
            const hasPermsCount = t.permissoes?.filter(p => p.st_acesso === 'S').length || 0;
            const isEditing = editingId === t.co_seq_tipo_funcionario;

            if (isEditing) {
              return (
                <div
                  key={t.co_seq_tipo_funcionario}
                  className="bg-neutral-900 border-2 border-indigo-500/50 rounded-xl p-5 shadow-xl shadow-black/50 relative"
                >
                  <button
                    onClick={closeEdit}
                    className="absolute top-4 right-4 text-neutral-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-widest mb-1.5">
                    Nome do Perfil
                  </label>
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="w-full bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-indigo-500/50 outline-none mb-5"
                  />

                  <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-widest mb-3">
                    Acesso a Módulos e Submenus
                  </label>
                  <div className="space-y-1 mb-6 max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
                    {MODULES_TREE.map((group) => {
                      const allChildrenOn = group.children.every(c => !!editingPerms[c]);
                      const someChildrenOn = group.children.some(c => !!editingPerms[c]);
                      
                      return (
                        <div key={group.parent} className="rounded-lg border border-neutral-700/40 overflow-hidden">
                          {/* Parent toggle */}
                          <label className="flex items-center justify-between p-2.5 bg-neutral-800/60 cursor-pointer hover:bg-neutral-800 transition-colors">
                            <span className="text-xs font-bold text-white uppercase tracking-wider">
                              {group.parent}
                            </span>
                            <div className="relative inline-block w-10 align-middle select-none transition duration-200 ease-in">
                              <input
                                type="checkbox"
                                checked={!!editingPerms[group.parent]}
                                onChange={(e) => {
                                  const val = e.target.checked;
                                  setEditingPerms((prev) => {
                                    const next = { ...prev, [group.parent]: val };
                                    group.children.forEach(c => { next[c] = val; });
                                    return next;
                                  });
                                }}
                                className="toggle-checkbox absolute block w-5 h-5 rounded-full bg-white border-4 appearance-none cursor-pointer transition-transform duration-200 ease-in-out"
                                style={{
                                  transform: editingPerms[group.parent] ? "translateX(100%)" : "translateX(0)",
                                  borderColor: editingPerms[group.parent] ? "#6366f1" : "#52525b",
                                }}
                              />
                              <label className="toggle-label block overflow-hidden h-5 rounded-full bg-neutral-700 cursor-pointer" />
                            </div>
                          </label>
                          {/* Children toggles */}
                          {editingPerms[group.parent] && (
                            <div className="bg-neutral-900/40 divide-y divide-neutral-800/30">
                              {group.children.map((child) => (
                                <label
                                  key={child}
                                  className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-neutral-800/30 transition-colors"
                                >
                                  <span className="text-[12px] font-medium text-neutral-400 pl-2">
                                    {child}
                                  </span>
                                  <div className="relative inline-block w-9 align-middle select-none transition duration-200 ease-in">
                                    <input
                                      type="checkbox"
                                      checked={!!editingPerms[child]}
                                      onChange={(e) =>
                                        setEditingPerms((prev) => ({
                                          ...prev,
                                          [child]: e.target.checked,
                                        }))
                                      }
                                      className="toggle-checkbox absolute block w-4 h-4 rounded-full bg-white border-[3px] appearance-none cursor-pointer transition-transform duration-200 ease-in-out"
                                      style={{
                                        transform: editingPerms[child] ? "translateX(125%)" : "translateX(0)",
                                        borderColor: editingPerms[child] ? "#818cf8" : "#52525b",
                                      }}
                                    />
                                    <label className="toggle-label block overflow-hidden h-4 rounded-full bg-neutral-700 cursor-pointer" />
                                  </div>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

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
                key={t.co_seq_tipo_funcionario}
                className="bg-neutral-800/30 border border-neutral-700/50 rounded-xl p-5 hover:bg-neutral-800/60 hover:border-indigo-500/30 transition-all group relative flex flex-col"
              >
                <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => openEdit(t)}
                    className="p-1.5 text-neutral-400 hover:text-indigo-400 hover:bg-indigo-400/10 rounded-md transition-colors"
                    title="Editar Permissões"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {deleteConfirm === t.co_seq_tipo_funcionario ? (
                    <div className="flex gap-1">
                       <button
                         onClick={() => handleDelete(t.co_seq_tipo_funcionario)}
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
                      onClick={() => setDeleteConfirm(t.co_seq_tipo_funcionario)}
                      className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 mb-4 pr-20">
                  <div className="w-10 h-10 rounded-lg bg-neutral-800 border border-neutral-700/50 flex flex-col items-center justify-center font-mono text-xs text-neutral-500">
                    <span className="text-[10px] uppercase text-neutral-600 leadnig-none">ID</span>
                    <span className="text-white font-semibold">{t.co_seq_tipo_funcionario}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {t.ds_tipo_funcionario}
                    </h3>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-neutral-700/30">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-400 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-emerald-400" />
                      {hasPermsCount} {hasPermsCount === 1 ? 'módulo liberado' : 'módulos liberados'}
                    </span>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-indigo-400/70 opacity-0 group-hover:opacity-100 transition-opacity">
                      Editar Acesso →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {tipos.length === 0 && !isCreating && (
            <div className="col-span-full py-16 flex border border-dashed border-neutral-700 rounded-xl justify-center items-center text-neutral-500">
              Nenhum perfil cadastrado.
            </div>
          )}
        </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}}/>
    </div>
  );
}

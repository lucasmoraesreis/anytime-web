"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Users,
  Trash2,
  Pencil,
  Plus,
  Phone,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mail,
  CreditCard,
  Calendar,
} from "lucide-react";
import {
  deletePessoa,
  deletePessoasBatch,
} from "@/app/actions/system.actions";
import { PessoaFormModal } from "./PessoaFormModal";

interface Telefone {
  co_seq_telefone: number;
  nu_ddd: string | null;
  nu_telefone: string;
  tipo: { ds_tipo_telefone: string } | null;
}

interface Pessoa {
  co_seq_pessoa: number;
  no_pessoa: string;
  nu_cpf: string | null;
  ds_email: string | null;
  dt_cadastro: string | Date | null;
  telefones: Telefone[];
}

interface Props {
  pessoas: Pessoa[];
}

type SortField = "codigo" | "nome" | "cpf" | "email";
type SortDir = "asc" | "desc";

export function PessoaFisicaClient({ pessoas }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [sortField, setSortField] = useState<SortField>("nome");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [batchDeleteConfirm, setBatchDeleteConfirm] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPessoa, setEditingPessoa] = useState<Pessoa | undefined>(undefined);

  function openCreate() {
    setEditingPessoa(undefined);
    setModalOpen(true);
  }

  function openEdit(p: Pessoa) {
    setEditingPessoa(p);
    setModalOpen(true);
  }

  function handleModalSuccess() {
    setModalOpen(false);
    setFeedback({
      type: "success",
      message: editingPessoa ? "Pessoa atualizada!" : "Pessoa cadastrada com sucesso!"
    });
    startTransition(() => router.refresh());
    setTimeout(() => setFeedback(null), 4000);
  }

  const filtered = useMemo(() => {
    let result = pessoas;

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.no_pessoa?.toLowerCase().includes(q) ||
          p.nu_cpf?.includes(q) ||
          p.ds_email?.toLowerCase().includes(q) ||
          String(p.co_seq_pessoa).includes(q) ||
          p.telefones?.some(
            (t) =>
              t.nu_telefone?.includes(q) || t.nu_ddd?.includes(q)
          )
      );
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "codigo":
          cmp = a.co_seq_pessoa - b.co_seq_pessoa;
          break;
        case "nome":
          cmp = (a.no_pessoa || "").localeCompare(b.no_pessoa || "");
          break;
        case "cpf":
          cmp = (a.nu_cpf || "").localeCompare(b.nu_cpf || "");
          break;
        case "email":
          cmp = (a.ds_email || "").localeCompare(b.ds_email || "");
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [pessoas, search, sortField, sortDir]);

  const allSelected =
    filtered.length > 0 &&
    filtered.every((p) => selected.has(p.co_seq_pessoa));

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((p) => p.co_seq_pessoa)));
    }
  }

  function toggleSelect(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleDelete(id: number) {
    setDeleting(true);
    const res = await deletePessoa(id);
    setDeleting(false);
    if (res.success) {
      setFeedback({
        type: "success",
        message: "Pessoa excluída com sucesso!",
      });
      setDeleteConfirm(null);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleBatchDelete() {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    setDeleting(true);
    const res = await deletePessoasBatch(ids);
    setDeleting(false);
    if (res.success) {
      setFeedback({
        type: "success",
        message: `${ids.length} pessoa(s) excluída(s) com sucesso!`,
      });
      setBatchDeleteConfirm(false);
      setSelected(new Set());
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field)
      return (
        <ChevronUp className="w-3 h-3 text-neutral-600 opacity-0 group-hover:opacity-100 transition-opacity" />
      );
    return sortDir === "asc" ? (
      <ChevronUp className="w-3 h-3 text-indigo-400" />
    ) : (
      <ChevronDown className="w-3 h-3 text-indigo-400" />
    );
  }

  function formatPhone(tel: Telefone) {
    const ddd = tel.nu_ddd ? `(${tel.nu_ddd}) ` : "";
    const tipoLabel = tel.tipo?.ds_tipo_telefone
      ? ` (${tel.tipo.ds_tipo_telefone})`
      : "";
    return `${ddd}${tel.nu_telefone}${tipoLabel}`;
  }

  function formatDate(d: string | Date | null) {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleDateString("pt-BR");
    } catch {
      return "—";
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-[1400px] mx-auto space-y-5">
        {/* Feedback Toast */}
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

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link
                href="/dashboard"
                className="text-neutral-500 hover:text-white transition-colors text-sm"
              >
                &larr; Voltar
              </Link>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                Clientes Pessoa Física
              </h1>
              <span className="text-xs font-mono text-neutral-500 bg-neutral-800/70 px-2 py-0.5 rounded-md">
                {pessoas.length} registros
              </span>
            </div>
            <p className="text-neutral-500 text-sm ml-11">
              Cadastro completo de pessoas físicas no sistema
            </p>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95">
            <Plus className="w-4 h-4" />
            Nova Pessoa
          </button>
        </div>

        {/* Search + Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por nome, CPF, e-mail, telefone ou código..."
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-10 pr-10 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded text-neutral-500 hover:text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {selected.size > 0 && (
            <button
              onClick={() => setBatchDeleteConfirm(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-600/10 border border-red-600/30 hover:bg-red-600/20 text-red-400 text-sm font-medium rounded-lg transition-all whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              Excluir Selecionados ({selected.size})
            </button>
          )}
        </div>

        {/* Results info */}
        {search && (
          <div className="flex items-center gap-2 text-xs text-neutral-500">
            <Users className="w-3.5 h-3.5" />
            {filtered.length}{" "}
            {filtered.length === 1 ? "resultado" : "resultados"} para{" "}
            <span className="text-indigo-400 font-semibold">
              &ldquo;{search}&rdquo;
            </span>
          </div>
        )}

        {/* Table */}
        <div className="rounded-xl border border-neutral-800 overflow-hidden bg-neutral-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-800">
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-neutral-600 bg-neutral-800 text-indigo-500 focus:ring-indigo-500/20 cursor-pointer accent-indigo-500"
                    />
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider cursor-pointer select-none group"
                    onClick={() => toggleSort("codigo")}
                  >
                    <div className="flex items-center gap-1">
                      Código <SortIcon field="codigo" />
                    </div>
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider cursor-pointer select-none group min-w-[250px]"
                    onClick={() => toggleSort("nome")}
                  >
                    <div className="flex items-center gap-1">
                      Nome Completo <SortIcon field="nome" />
                    </div>
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider cursor-pointer select-none group"
                    onClick={() => toggleSort("cpf")}
                  >
                    <div className="flex items-center gap-1">
                      <CreditCard className="w-3 h-3" /> CPF{" "}
                      <SortIcon field="cpf" />
                    </div>
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider cursor-pointer select-none group"
                    onClick={() => toggleSort("email")}
                  >
                    <div className="flex items-center gap-1">
                      <Mail className="w-3 h-3" /> E-mail{" "}
                      <SortIcon field="email" />
                    </div>
                  </th>
                  <th className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Telefones
                    </div>
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-neutral-400 uppercase tracking-wider w-16">
                    Editar
                  </th>
                  <th className="px-3 py-3 text-center text-xs font-semibold text-neutral-400 uppercase tracking-wider w-16">
                    Excluir
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                {filtered.map((p, idx) => (
                  <tr
                    key={p.co_seq_pessoa}
                    className={`transition-colors hover:bg-neutral-800/30 ${
                      selected.has(p.co_seq_pessoa)
                        ? "bg-indigo-500/5"
                        : idx % 2 === 0
                        ? "bg-transparent"
                        : "bg-neutral-900/30"
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selected.has(p.co_seq_pessoa)}
                        onChange={() => toggleSelect(p.co_seq_pessoa)}
                        className="w-4 h-4 rounded border-neutral-600 bg-neutral-800 text-indigo-500 focus:ring-indigo-500/20 cursor-pointer accent-indigo-500"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-neutral-400 text-xs">
                      {p.co_seq_pessoa}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="text-white font-medium text-sm">
                        {p.no_pessoa || "Sem Nome"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-neutral-300 text-xs whitespace-nowrap">
                      {p.nu_cpf || (
                        <span className="text-neutral-600">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-neutral-400 text-xs truncate max-w-[200px]">
                      {p.ds_email || (
                        <span className="text-neutral-600">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {p.telefones && p.telefones.length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          {p.telefones.map((tel) => (
                            <span
                              key={tel.co_seq_telefone}
                              className="text-emerald-400 text-xs font-mono"
                            >
                              {formatPhone(tel)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-neutral-600 text-xs italic">
                          Sem telefone cadastrado
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        className="p-1.5 rounded-lg text-neutral-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-all"
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {deleteConfirm === p.co_seq_pessoa ? (
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() => handleDelete(p.co_seq_pessoa)}
                            disabled={deleting}
                            className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded font-medium disabled:opacity-50 transition-all"
                          >
                            {deleting ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              "Sim"
                            )}
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="px-2 py-1 text-xs bg-neutral-700 hover:bg-neutral-600 text-white rounded font-medium transition-all"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirm(p.co_seq_pessoa)}
                          className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filtered.length === 0 && search && (
            <div className="py-16 text-center">
              <Search className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">
                Nenhuma pessoa encontrada para{" "}
                <span className="text-white font-semibold">
                  &ldquo;{search}&rdquo;
                </span>
              </p>
              <button
                onClick={() => setSearch("")}
                className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Limpar pesquisa
              </button>
            </div>
          )}

          {pessoas.length === 0 && (
            <div className="py-16 text-center text-neutral-500">
              Nenhuma pessoa cadastrada no banco de dados.
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between text-xs text-neutral-600">
          <span>
            Mostrando {filtered.length} de {pessoas.length} pessoas
          </span>
          {selected.size > 0 && (
            <span className="text-indigo-400">
              {selected.size} selecionado(s)
            </span>
          )}
        </div>
      </div>

      {/* Batch Delete Confirmation Modal */}
      {batchDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-neutral-900 border border-neutral-700 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-red-500/10">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-lg font-bold text-white">
                Confirmar Exclusão em Massa
              </h3>
            </div>
            <p className="text-neutral-400 text-sm mb-6">
              Tem certeza que deseja excluir{" "}
              <span className="text-red-400 font-bold">{selected.size}</span>{" "}
              pessoa(s)? Esta ação não pode ser desfeita. Todos os dados
              relacionados (telefones, usuários, funcionários) serão removidos.
            </p>
            <div className="max-h-40 overflow-y-auto mb-6 border border-neutral-800 rounded-lg p-3 space-y-1 text-xs">
              {Array.from(selected).map((id) => {
                const p = pessoas.find((x) => x.co_seq_pessoa === id);
                return (
                  <div key={id} className="text-neutral-400 truncate">
                    <span className="text-neutral-600 font-mono mr-2">
                      #{id}
                    </span>
                    {p?.no_pessoa || "—"}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setBatchDeleteConfirm(false)}
                className="px-5 py-2.5 text-sm font-medium bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={handleBatchDelete}
                disabled={deleting}
                className="px-5 py-2.5 text-sm font-medium bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                Excluir {selected.size} Pessoa(s)
              </button>
            </div>
          </div>
        </div>
      )}

      <PessoaFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        pessoa={editingPessoa}
        onSuccess={handleModalSuccess}
      />
    </div>
  );
}

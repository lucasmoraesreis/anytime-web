"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Building2,
  Trash2,
  Pencil,
  Plus,
  Phone,
  ChevronUp,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { deleteCliente, deleteClientesBatch } from "@/app/actions/system.actions";
import { ClienteFormModal } from "./ClienteFormModal";

interface Telefone {
  co_seq_telefone: number;
  nu_ddd: string | null;
  nu_telefone: string;
  tipo: { ds_tipo_telefone: string };
}

interface Cliente {
  co_seq_pessoa_juridica: number;
  no_razao_social: string;
  no_fantasia: string | null;
  nu_cnpj: string;
  ds_endereco: string | null;
  ds_bairro: string | null;
  ds_cidade: string | null;
  ds_uf: string | null;
  nu_cep: string | null;
  telefones: Telefone[];
}

interface Props {
  clientes: Cliente[];
}

type SortField = "codigo" | "cnpj" | "razao_social";
type SortDir = "asc" | "desc";

export function ClientesClient({ clientes }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [sortField, setSortField] = useState<SortField>("razao_social");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [batchDeleteConfirm, setBatchDeleteConfirm] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | undefined>(undefined);

  function openCreate() {
    setEditingCliente(undefined);
    setModalOpen(true);
  }

  function openEdit(c: Cliente) {
    setEditingCliente(c);
    setModalOpen(true);
  }

  function handleModalSuccess() {
    setModalOpen(false);
    setFeedback({
      type: "success",
      message: editingCliente ? "Cliente atualizado com sucesso!" : "Cliente cadastrado com sucesso!",
    });
    startTransition(() => router.refresh());
    setTimeout(() => setFeedback(null), 4000);
  }

  // Filter + sort
  const filtered = useMemo(() => {
    let result = clientes;

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(
        (cli) =>
          cli.no_razao_social?.toLowerCase().includes(q) ||
          cli.no_fantasia?.toLowerCase().includes(q) ||
          cli.nu_cnpj?.includes(q) ||
          cli.ds_cidade?.toLowerCase().includes(q) ||
          cli.ds_uf?.toLowerCase().includes(q) ||
          String(cli.co_seq_pessoa_juridica).includes(q)
      );
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "codigo":
          cmp = a.co_seq_pessoa_juridica - b.co_seq_pessoa_juridica;
          break;
        case "cnpj":
          cmp = (a.nu_cnpj || "").localeCompare(b.nu_cnpj || "");
          break;
        case "razao_social":
          cmp = (a.no_razao_social || "").localeCompare(
            b.no_razao_social || ""
          );
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [clientes, search, sortField, sortDir]);

  const allFilteredIds = useMemo(
    () => new Set(filtered.map((c) => c.co_seq_pessoa_juridica)),
    [filtered]
  );

  const allSelected =
    filtered.length > 0 &&
    filtered.every((c) => selected.has(c.co_seq_pessoa_juridica));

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
      setSelected(new Set(filtered.map((c) => c.co_seq_pessoa_juridica)));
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
    const res = await deleteCliente(id);
    setDeleting(false);
    if (res.success) {
      setFeedback({
        type: "success",
        message: "Cliente excluído com sucesso!",
      });
      setDeleteConfirm(null);
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      startTransition(() => router.refresh());
    } else {
      setFeedback({
        type: "error",
        message: `Erro: ${res.error}`,
      });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleBatchDelete() {
    const ids = Array.from(selected);
    if (ids.length === 0) return;
    setDeleting(true);
    const res = await deleteClientesBatch(ids);
    setDeleting(false);
    if (res.success) {
      setFeedback({
        type: "success",
        message: `${ids.length} cliente(s) excluído(s) com sucesso!`,
      });
      setBatchDeleteConfirm(false);
      setSelected(new Set());
      startTransition(() => router.refresh());
    } else {
      setFeedback({
        type: "error",
        message: `Erro: ${res.error}`,
      });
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
    return `${ddd}${tel.nu_telefone}`;
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-8 font-sans transition-colors duration-500">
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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link
                href="/dashboard"
                className="text-muted-foreground hover:text-foreground transition-colors text-sm"
              >
                &larr; Voltar
              </Link>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                Clientes
              </h1>
              <span className="text-xs font-mono text-muted-foreground bg-foreground/[0.07] px-2 py-0.5 rounded-md">
                {clientes.length} registros
              </span>
            </div>
            <p className="text-muted-foreground text-sm ml-11">
              Gerenciamento das entidades fiscais e parceiros de negócio
            </p>
          </div>
          <button onClick={openCreate} className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95">
            <Plus className="w-4 h-4" />
            Nova Empresa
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
              placeholder="Pesquisar por nome, CNPJ, código, cidade ou UF..."
              className="w-full bg-card border border-border rounded-lg pl-10 pr-10 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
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
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Building2 className="w-3.5 h-3.5" />
            {filtered.length}{" "}
            {filtered.length === 1 ? "resultado" : "resultados"} para{" "}
            <span className="text-indigo-400 font-semibold">
              &ldquo;{search}&rdquo;
            </span>
          </div>
        )}

        {/* Table */}
        <div className="rounded-xl border border-border overflow-hidden bg-card/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-card border-b border-border">
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-neutral-600 bg-neutral-800 text-indigo-500 focus:ring-indigo-500/20 cursor-pointer accent-indigo-500"
                    />
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider cursor-pointer select-none group"
                    onClick={() => toggleSort("codigo")}
                  >
                    <div className="flex items-center gap-1">
                      Código <SortIcon field="codigo" />
                    </div>
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider cursor-pointer select-none group"
                    onClick={() => toggleSort("cnpj")}
                  >
                    <div className="flex items-center gap-1">
                      CNPJ <SortIcon field="cnpj" />
                    </div>
                  </th>
                  <th
                    className="px-3 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider cursor-pointer select-none group min-w-[280px]"
                    onClick={() => toggleSort("razao_social")}
                  >
                    <div className="flex items-center gap-1">
                      Razão Social <SortIcon field="razao_social" />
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
              <tbody className="divide-y divide-border/50">
                {filtered.map((cli, idx) => (
                  <tr
                    key={cli.co_seq_pessoa_juridica}
                    className={`transition-colors hover:bg-foreground/[0.04] ${
                      selected.has(cli.co_seq_pessoa_juridica)
                        ? "bg-primary/5"
                        : idx % 2 === 0
                        ? "bg-transparent"
                        : "bg-foreground/[0.02]"
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selected.has(cli.co_seq_pessoa_juridica)}
                        onChange={() =>
                          toggleSelect(cli.co_seq_pessoa_juridica)
                        }
                        className="w-4 h-4 rounded border-border bg-card text-primary focus:ring-primary/20 cursor-pointer accent-primary"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-muted-foreground text-xs">
                      {cli.co_seq_pessoa_juridica}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-foreground/70 text-xs whitespace-nowrap">
                      {cli.nu_cnpj || (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="text-foreground font-medium text-sm">
                        {cli.no_razao_social || cli.no_fantasia || "Sem Nome"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      {cli.telefones && cli.telefones.length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          {cli.telefones.map((tel) => (
                            <span
                              key={tel.co_seq_telefone}
                              className="text-emerald-500 text-xs font-mono"
                              title={tel.tipo?.ds_tipo_telefone || "Telefone"}
                            >
                              {formatPhone(tel)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <button
                        onClick={() => openEdit(cli)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all"
                        title="Editar"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      {deleteConfirm === cli.co_seq_pessoa_juridica ? (
                        <div className="flex items-center gap-1 justify-center">
                          <button
                            onClick={() =>
                              handleDelete(cli.co_seq_pessoa_juridica)
                            }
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
                            className="px-2 py-1 text-xs bg-foreground/[0.08] hover:bg-foreground/[0.14] text-foreground rounded font-medium transition-all"
                          >
                            Não
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() =>
                            setDeleteConfirm(cli.co_seq_pessoa_juridica)
                          }
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all"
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
              <Search className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">
                Nenhum cliente encontrado para{" "}
                <span className="text-foreground font-semibold">
                  &ldquo;{search}&rdquo;
                </span>
              </p>
              <button
                onClick={() => setSearch("")}
                className="mt-3 text-xs text-primary hover:text-primary/80 transition-colors"
              >
                Limpar pesquisa
              </button>
            </div>
          )}

          {clientes.length === 0 && (
            <div className="py-16 text-center text-muted-foreground">
              Nenhum cliente encontrado no banco de dados.
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Mostrando {filtered.length} de {clientes.length} clientes
          </span>
          {selected.size > 0 && (
            <span className="text-primary">
              {selected.size} selecionado(s)
            </span>
          )}
        </div>
      </div>

      {/* Batch Delete Confirmation Modal */}
      {batchDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-red-500/10">
                <AlertTriangle className="w-6 h-6 text-red-500" />
              </div>
              <h3 className="text-lg font-bold text-foreground">
                Confirmar Exclusão em Massa
              </h3>
            </div>
            <p className="text-muted-foreground text-sm mb-6">
              Tem certeza que deseja excluir{" "}
              <span className="text-red-500 font-bold">{selected.size}</span>{" "}
              cliente(s)? Esta ação não pode ser desfeita.
            </p>
            <div className="max-h-40 overflow-y-auto mb-6 border border-border rounded-lg p-3 space-y-1 text-xs">
              {Array.from(selected).map((id) => {
                const cli = clientes.find(
                  (c) => c.co_seq_pessoa_juridica === id
                );
                return (
                  <div key={id} className="text-muted-foreground truncate">
                    <span className="text-muted-foreground/50 font-mono mr-2">
                      #{id}
                    </span>
                    {cli?.no_razao_social || "—"}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3 justify-end">
               <button
                onClick={() => setBatchDeleteConfirm(false)}
                className="px-5 py-2.5 text-sm font-medium bg-foreground/[0.08] hover:bg-foreground/[0.14] text-foreground rounded-lg transition-all"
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
                Excluir {selected.size} Cliente(s)
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <ClienteFormModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          cliente={editingCliente}
          onSuccess={handleModalSuccess}
        />
      )}
    </div>
  );
}

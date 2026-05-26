"use client";

import { useState, useTransition } from "react";
import { getServiceOrders } from "@/app/actions/os";
import { deleteOrdemServico } from "@/app/actions/system.actions";
import { Trash2, AlertTriangle, Loader2, Search, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface OsItem {
  id: number;
  co_seq_ordem_servico: number;
  nu_chamado: string;
  st_resolvido: string;
  dt_inicio: string;
  ds_problema: string | null;
  no_razao_social: string;
  no_pessoa_tecnico: string;
}

export function ExcluirOSClient({ ordens }: { ordens: OsItem[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const filtered = ordens.filter(os => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      os.nu_chamado?.toLowerCase().includes(q) ||
      os.no_razao_social?.toLowerCase().includes(q)
    );
  });

  async function handleDelete(id: number) {
    startTransition(async () => {
      const res = await deleteOrdemServico(id);
      if (res.success) {
        setFeedback({ type: "success", message: "O.S. excluída com sucesso!" });
        setConfirmId(null);
        router.refresh();
      } else {
        setFeedback({ type: "error", message: `Erro: ${res.error}` });
      }
      setTimeout(() => setFeedback(null), 4000);
    });
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">

        {feedback && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right ${
            feedback.type === "success" ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200" : "bg-red-950/90 border-red-700/50 text-red-200"
          }`}>
            {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-red-400" />}
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-red-900/30 pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/dashboard" className="text-neutral-500 hover:text-white text-sm">&larr; Voltar</Link>
              <h1 className="text-2xl md:text-3xl font-bold text-red-400 flex items-center gap-3">
                <Trash2 className="w-7 h-7" />
                EXCLUIR O.S.
              </h1>
            </div>
            <p className="text-neutral-500 text-sm ml-11">
              ⚠️ Atenção: A exclusão é permanente e não pode ser desfeita. Todos os comentários e intervenções relacionados serão apagados.
            </p>
          </div>
        </div>

        {/* Warning Banner */}
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-300 font-semibold text-sm">Zona de Perigo</p>
            <p className="text-red-400/80 text-xs mt-0.5">Esta página permite excluir permanentemente Ordens de Serviço do banco de dados. Use somente quando necessário.</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Pesquisar O.S. por número ou cliente..."
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-red-500/50 transition-all"
          />
        </div>

        {/* List */}
        <div className="space-y-3">
          {filtered.map(os => (
            <div key={os.co_seq_ordem_servico} className="bg-neutral-900 border border-neutral-800 hover:border-red-900/50 rounded-xl p-4 flex items-center justify-between gap-4 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-mono text-red-400 font-bold">#{os.nu_chamado}</span>
                  <span className={`text-xs px-2 py-0.5 rounded border ${
                    os.st_resolvido === "S" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    os.st_resolvido === "N" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                  }`}>
                    {os.st_resolvido === "S" ? "Resolvido" : os.st_resolvido === "N" ? "Aberto" : "Em Análise"}
                  </span>
                  <span className="text-xs text-neutral-600 font-mono">{os.dt_inicio}</span>
                </div>
                <p className="text-sm font-semibold text-neutral-300 truncate">{os.no_razao_social}</p>
                <p className="text-xs text-neutral-500 truncate mt-0.5">{os.ds_problema || "Sem descrição"}</p>
              </div>

              <div className="flex-shrink-0">
                {confirmId === os.co_seq_ordem_servico ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-400">Confirmar?</span>
                    <button
                      onClick={() => handleDelete(os.co_seq_ordem_servico)}
                      disabled={isPending}
                      className="px-3 py-1.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded font-bold disabled:opacity-50 transition-colors flex items-center gap-1"
                    >
                      {isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                      Sim, Excluir
                    </button>
                    <button
                      onClick={() => setConfirmId(null)}
                      className="px-3 py-1.5 text-xs bg-neutral-700 hover:bg-neutral-600 text-white rounded transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmId(os.co_seq_ordem_servico)}
                    className="flex items-center gap-2 px-4 py-2 text-sm bg-red-600/10 border border-red-600/30 hover:bg-red-600/20 text-red-400 rounded-lg transition-all font-medium"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir
                  </button>
                )}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="py-16 text-center text-neutral-500">
              Nenhuma O.S. encontrada.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

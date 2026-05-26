"use client";

import { useState } from "react";
import {
  Search, Trash2, Calendar, User, FileText, RotateCcw,
  AlertTriangle, ClipboardList, CheckCircle2, Loader2
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { restoreOrdemServico } from "@/app/actions/system.actions";

interface OsExcluidaItem {
  co_seq_ordem_servico: number;
  nu_chamado: string;
  ds_problema: string | null;
  dt_inicio: any;
  cliente: any;
  cliente_pf: any;
  tecnico: any;
  tipo: any;
  exclusao: {
    ds_justificativa: string;
    dt_exclusao: any;
    funcionario: {
      pessoa: { no_pessoa: string };
    };
  } | null;
}

export function ExcluidasClient({ ordens }: { ordens: OsExcluidaItem[] }) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const filtered = ordens.filter(os => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      os.nu_chamado?.toLowerCase().includes(q) ||
      os.ds_problema?.toLowerCase().includes(q) ||
      os.exclusao?.ds_justificativa?.toLowerCase().includes(q) ||
      os.cliente?.no_razao_social?.toLowerCase().includes(q) ||
      os.cliente?.no_fantasia?.toLowerCase().includes(q) ||
      os.cliente_pf?.no_pessoa?.toLowerCase().includes(q)
    );
  });

  function formatDate(dt: any) {
    if (!dt) return "—";
    try {
      return new Date(dt).toLocaleDateString("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
      });
    } catch { return "—"; }
  }

  async function handleRestore(osId: number) {
    setRestoringId(osId);
    try {
      const res = await restoreOrdemServico(osId);
      if (res.success) {
        setFeedback({ type: "success", message: "O.S. restaurada com sucesso! Ela voltou para o dashboard do técnico." });
        setConfirmId(null);
        router.refresh();
      } else {
        setFeedback({ type: "error", message: `Erro: ${res.error}` });
      }
    } catch (e: any) {
      setFeedback({ type: "error", message: `Erro: ${e.message}` });
    }
    setRestoringId(null);
    setTimeout(() => setFeedback(null), 4000);
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Feedback Toast */}
        {feedback && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right ${
            feedback.type === "success"
              ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200"
              : "bg-red-950/90 border-red-700/50 text-red-200"
          }`}>
            {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-red-400" />}
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-red-900/30 pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/dashboard" className="text-neutral-500 hover:text-white transition-colors text-sm">&larr; Voltar</Link>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-red-400 flex items-center gap-3">
                <Trash2 className="w-7 h-7" />
                O.S. Excluídas
              </h1>
              <span className="text-xs font-mono text-neutral-500 bg-neutral-800/70 px-2 py-0.5 rounded-md">
                {ordens.length} registros
              </span>
            </div>
            <p className="text-neutral-500 text-sm ml-11">
              Registro de todas as Ordens de Serviço que foram excluídas, com justificativa e responsável.
            </p>
          </div>
        </div>

        {/* Info Banner */}
        <div className="p-4 bg-amber-500/5 border border-amber-500/15 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 font-semibold text-sm">Registros de Exclusão</p>
            <p className="text-amber-400/70 text-xs mt-0.5">
              As O.S. excluídas são mantidas para auditoria. Utilize o botão "Restaurar" para devolver a O.S. ao dashboard do funcionário responsável.
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Pesquisar por número, cliente, justificativa..."
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20 transition-all"
          />
        </div>

        {/* List */}
        <div className="space-y-3">
          {filtered.map(os => {
            const clienteNome = os.cliente?.no_fantasia || os.cliente?.no_razao_social || os.cliente_pf?.no_pessoa || "Desconhecido";
            const excluidoPor = os.exclusao?.funcionario?.pessoa?.no_pessoa || "Desconhecido";
            const isConfirming = confirmId === os.co_seq_ordem_servico;
            const isRestoring = restoringId === os.co_seq_ordem_servico;

            return (
              <div
                key={os.co_seq_ordem_servico}
                className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 hover:border-red-900/40 transition-all"
              >
                {/* Top row */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono text-red-400 font-bold text-sm">
                      #{os.nu_chamado}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border bg-red-500/10 text-red-400 border-red-500/20 uppercase tracking-wider">
                      Excluída
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs text-neutral-500">
                      <Calendar className="w-3 h-3" />
                      <span className="font-mono">Aberta: {os.dt_inicio ? new Date(os.dt_inicio).toLocaleDateString("pt-BR") : "—"}</span>
                    </div>
                    {/* Restore Button */}
                    {isConfirming ? (
                      <div className="flex items-center gap-2 animate-in fade-in">
                        <span className="text-xs text-amber-400 font-medium">Restaurar?</span>
                        <button
                          onClick={() => handleRestore(os.co_seq_ordem_servico)}
                          disabled={isRestoring}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all disabled:opacity-50 flex items-center gap-1.5"
                        >
                          {isRestoring ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                          Sim
                        </button>
                        <button
                          onClick={() => setConfirmId(null)}
                          className="px-3 py-1.5 bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-medium rounded-lg transition-all"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmId(os.co_seq_ordem_servico)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 hover:border-emerald-500/40 text-emerald-400 text-xs font-semibold rounded-lg transition-all"
                        title="Restaurar O.S."
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restaurar
                      </button>
                    )}
                  </div>
                </div>

                {/* Client & Problem */}
                <p className="text-sm font-semibold text-neutral-200 mb-1">{clienteNome}</p>
                <p className="text-xs text-neutral-500 mb-4 line-clamp-2">{os.ds_problema || "Sem descrição"}</p>

                {/* Exclusion Details */}
                <div className="bg-red-500/5 border border-red-500/10 rounded-lg p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                    <div className="flex items-center gap-1.5 text-neutral-400">
                      <User className="w-3 h-3 text-red-400" />
                      <span className="text-neutral-300 font-medium">{excluidoPor}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-neutral-400">
                      <Calendar className="w-3 h-3 text-red-400" />
                      <span className="font-mono">{formatDate(os.exclusao?.dt_exclusao)}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5 text-xs">
                    <FileText className="w-3 h-3 text-red-400 mt-0.5 flex-shrink-0" />
                    <p className="text-neutral-300 leading-relaxed">
                      <span className="text-red-400 font-semibold">Justificativa: </span>
                      {os.exclusao?.ds_justificativa || "Nenhuma justificativa registrada"}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="py-16 text-center">
              <ClipboardList className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
              <p className="text-neutral-500 text-sm">
                {searchTerm 
                  ? `Nenhuma O.S. excluída encontrada para "${searchTerm}"` 
                  : "Nenhuma O.S. excluída encontrada."
                }
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-xs text-neutral-600">
          Exibindo {filtered.length} de {ordens.length} O.S. excluídas
        </div>
      </div>
    </div>
  );
}

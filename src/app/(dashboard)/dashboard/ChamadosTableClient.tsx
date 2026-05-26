"use client";

import { useState, useTransition } from "react";
import { Check, Trash2, X, Loader2, Lock, FileText, AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { softDeleteOrdemServico } from "@/app/actions/system.actions";

interface DeleteModalProps {
  osId: number;
  nuChamado: string;
  onClose: () => void;
  onSuccess: () => void;
}

function DeleteModal({ osId, nuChamado, onClose, onSuccess }: DeleteModalProps) {
  const [justificativa, setJustificativa] = useState("");
  const [senha, setSenha] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!justificativa.trim()) {
      setError("A justificativa é obrigatória.");
      return;
    }
    if (!senha) {
      setError("Digite sua senha para confirmar.");
      return;
    }

    startTransition(async () => {
      const res = await softDeleteOrdemServico(osId, justificativa, senha);
      if (res.success) {
        onSuccess();
      } else {
        setError(res.error || "Erro ao excluir.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md mx-4 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Excluir O.S. #{nuChamado}</h3>
              <p className="text-[11px] text-muted-foreground">Esta ação requer justificativa e confirmação de senha</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-foreground/10 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold flex items-center gap-1.5">
              <FileText className="w-3 h-3" /> Justificativa da Exclusão
            </label>
            <textarea
              value={justificativa}
              onChange={e => { setJustificativa(e.target.value); setError(""); }}
              rows={3}
              className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all resize-none"
              placeholder="Descreva o motivo da exclusão desta O.S..."
              required
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold flex items-center gap-1.5">
              <Lock className="w-3 h-3" /> Confirmação de Senha
            </label>
            <input
              type="password"
              value={senha}
              onChange={e => { setSenha(e.target.value); setError(""); }}
              className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
              placeholder="Digite sua senha para confirmar..."
              required
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all uppercase tracking-wider"
            >
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              {isPending ? "Excluindo..." : "Confirmar Exclusão"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 bg-foreground/10 hover:bg-foreground/15 text-foreground text-xs font-bold rounded-xl transition-all uppercase tracking-wider"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ChamadosTableClient({ ordens, tecnicos }: { ordens: any[], tecnicos: any[] }) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; chamado: string } | null>(null);

  function handleDeleteSuccess() {
    setDeleteTarget(null);
    router.refresh();
  }

  return (
    <>
      {/* Delete Modal */}
      {deleteTarget && (
        <DeleteModal
          osId={deleteTarget.id}
          nuChamado={deleteTarget.chamado}
          onClose={() => setDeleteTarget(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}

      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="text-muted-foreground text-sm border-b border-border bg-foreground/[0.03]">
            <th className="p-4 font-semibold pl-6">Nº Chamado</th>
            <th className="p-4 font-semibold">Cliente</th>
            <th className="p-4 font-semibold">Problema Relatado</th>
            <th className="p-4 font-semibold">Status</th>
            <th className="p-4 font-semibold w-24 text-center">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {ordens?.map((os: any) => {
            return (
            <tr 
              key={os.co_seq_ordem_servico} 
              onClick={() => router.push(`/chamados/${os.co_seq_ordem_servico}`)}
              className="hover:bg-foreground/[0.04] transition-all duration-200 group cursor-pointer border-b border-border/50"
            >
              <td className="p-4 pl-6 text-sm font-mono text-muted-foreground">
                #{os.nu_chamado || os.co_seq_ordem_servico}
              </td>
              <td className="p-4">
                <p className="text-sm font-semibold text-foreground group-hover:text-pink-500 transition-colors">
                  {os.cliente?.no_fantasia || os.cliente?.no_razao_social || os.cliente_pf?.no_pessoa || 'Desconhecido'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">Resp: {os.tecnico?.pessoa?.no_pessoa || 'Nenhum'}</p>
              </td>
              <td className="p-4">
                <p className="text-sm text-foreground/80 max-w-[12rem] truncate" title={os.ds_problema}>
                  {os.ds_problema || 'N/A'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{os.tipo?.ds_tipo_servico || 'Assistência Técnica'}</p>
              </td>
              <td className="p-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border
                    ${os.st_resolvido === 'S' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                      os.st_resolvido === 'N' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-blue-500/10 text-blue-500 border-blue-500/20'}`}>
                    {os.st_resolvido === 'S' ? 'Resolvido' : os.st_resolvido === 'N' ? 'Aberto' : 'Em Análise'}
                  </span>
              </td>
              <td className="p-4 text-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget({
                      id: os.co_seq_ordem_servico,
                      chamado: os.nu_chamado || String(os.co_seq_ordem_servico),
                    });
                  }}
                  className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                  title="Excluir O.S."
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </td>
            </tr>
          )})}
          {!ordens?.length && (
            <tr>
              <td colSpan={5} className="p-12 text-center">
                <p className="text-muted-foreground text-sm">Nenhuma Ordem de Serviço encontrada.</p>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}

"use client";

import { useState, useTransition } from "react";
import { 
  Fuel, Plus, Trash2, Pencil,

  Check, X, AlertCircle, Loader2
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createGasolina, deleteGasolina, updateGasolina } from "@/app/actions/gasolina.actions";


interface Gasolina {
  co_seq_gasolina: number;
  dt_gasolina: Date | null;
  nu_valor: any; // Prisma Decimal
}

interface Props {
  historico: Gasolina[];
}

export function GasolinaClient({ historico }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // States for Creating & Editing
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newValor, setNewValor] = useState("");


  async function handleDelete(id: number) {
    if (!confirm("Tem certeza que deseja excluir esta medição de valor?")) return;
    setProcessingId(id);
    const res = await deleteGasolina(id);
    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: "Excluído com sucesso." });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error || "Erro desconhecido" });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleCreate() {
    if (!newDate.trim() || !newValor.trim()) return setFeedback({ type: "error", message: "Data e Valor são obrigatórios." });
    setProcessingId(-1);
    
    const valorNum = parseFloat(newValor.replace(",", "."));

    // Se estiver editando
    if (editingId) {
      const res = await updateGasolina(editingId, newDate, valorNum);
      setProcessingId(null);
      if (res.success) {
        setFeedback({ type: "success", message: "Atualizado com sucesso!" });
        setEditingId(null);
        setNewDate("");
        setNewValor("");
        startTransition(() => router.refresh());
      } else {
        setFeedback({ type: "error", message: `Erro: ${res.error || "Erro desconhecido"}` });
      }
    } else {
      const res = await createGasolina(newDate, valorNum);
      setProcessingId(null);
      if (res.success) {
        setFeedback({ type: "success", message: "Criado com sucesso!" });
        setCreating(false);
        setNewDate("");
        setNewValor("");
        startTransition(() => router.refresh());
      } else {
        setFeedback({ type: "error", message: `Erro: ${res.error || "Erro desconhecido"}` });
      }
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  function startEdit(g: Gasolina) {
    setCreating(false);
    setEditingId(g.co_seq_gasolina);
    setNewDate(g.dt_gasolina ? new Date(g.dt_gasolina).toISOString().split('T')[0] : "");
    setNewValor(g.nu_valor !== null && g.nu_valor !== undefined ? Number(g.nu_valor).toString() : "");
  }

  function cancelEdit() {
    setEditingId(null);
    setCreating(false);
    setNewDate("");
    setNewValor("");
  }


  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[700px] mx-auto space-y-6">
        
        {feedback && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right fade-in duration-300 ${
            feedback.type === "success" ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200" : "bg-red-950/90 border-red-700/50 text-red-200"
          }`}>
            <AlertCircle className="w-5 h-5 opacity-80" />
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Fuel className="w-7 h-7 text-indigo-400" />
              Histórico Gasolina
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Registro histórico da variação do valor de combustível para uso em translados.
            </p>
          </div>
          
          {!creating && (
            <button
              onClick={() => {
                setCreating(true);
                setNewDate(new Date().toISOString().split('T')[0]);
              }}
              className="flex items-center justify-center gap-2 px-5 py-2 w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all whitespace-nowrap shadow-lg shadow-indigo-900/20"
            >
              <Plus className="w-4 h-4" />
              Lançar Valor
            </button>
          )}
        </div>

        {/* Table */}
        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-800">
                  <th className="px-6 py-4 font-bold text-neutral-300 w-24">CÓDIGO</th>
                  <th className="px-6 py-4 font-bold text-neutral-300 w-32">DATA</th>
                  <th className="px-6 py-4 font-bold text-neutral-300">VALOR (R$)</th>
                  <th className="px-6 py-4 font-bold text-neutral-300 w-24 text-center">AÇÕES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                
                {/* CREATE ROW */}
                {creating && (
                  <tr className="bg-indigo-500/10">
                     <td className="px-4 py-3 text-center">
                        <span className="text-xs text-indigo-500/60 font-medium">Auto</span>
                     </td>
                     <td className="px-4 py-3">
                        <input 
                           type="date"
                           value={newDate} 
                           onChange={e => setNewDate(e.target.value)}
                           className="bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                        />
                     </td>
                     <td className="px-4 py-3">
                        <input 
                           placeholder="Ex: 5.99"
                           type="number"
                           step="0.01"
                           value={newValor} 
                           onChange={e => setNewValor(e.target.value)}
                           className="bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                           onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                        />
                     </td>
                     <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                           <button onClick={handleCreate} disabled={processingId === -1} className="p-2 bg-indigo-600 hover:bg-indigo-700 rounded-md text-white transition-colors disabled:opacity-50">
                             {processingId === -1 ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4" />}
                           </button>
                           <button onClick={cancelEdit} className="p-2 bg-neutral-700 hover:bg-neutral-600 rounded-md text-white transition-colors">
                             <X className="w-4 h-4" />
                           </button>
                        </div>
                     </td>
                  </tr>
                )}

                {historico.map((g) => {
                  const isEditing = editingId === g.co_seq_gasolina;

                  if (isEditing) {
                    return (
                      <tr key={g.co_seq_gasolina} className="bg-indigo-500/10">
                         <td className="px-4 py-3 text-center">
                            <span className="text-xs text-indigo-500/60 font-medium">{g.co_seq_gasolina}</span>
                         </td>
                         <td className="px-4 py-3">
                            <input 
                               type="date"
                               value={newDate} 
                               onChange={e => setNewDate(e.target.value)}
                               className="bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                            />
                         </td>
                         <td className="px-4 py-3">
                            <input 
                               placeholder="Ex: 5.99"
                               type="number"
                               step="0.01"
                               value={newValor} 
                               onChange={e => setNewValor(e.target.value)}
                               className="bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                               onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                            />
                         </td>
                         <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-2">
                               <button onClick={handleCreate} disabled={processingId === -1} className="p-2 bg-indigo-600 hover:bg-indigo-700 rounded-md text-white transition-colors disabled:opacity-50">
                                 {processingId === -1 ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4" />}
                               </button>
                               <button onClick={cancelEdit} className="p-2 bg-neutral-700 hover:bg-neutral-600 rounded-md text-white transition-colors">
                                 <X className="w-4 h-4" />
                               </button>
                            </div>
                         </td>
                      </tr>
                    );
                  }

                  return (
                    <tr key={g.co_seq_gasolina} className="hover:bg-neutral-800/40 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-neutral-800 text-neutral-400 text-xs font-mono border border-neutral-700/50">
                          {g.co_seq_gasolina}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-semibold text-neutral-300 font-mono">
                        {g.dt_gasolina ? new Date(g.dt_gasolina).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : "-"}
                      </td>
                      <td className="px-6 py-4 text-neutral-200 font-mono text-lg text-emerald-400">
                        {g.nu_valor !== null && g.nu_valor !== undefined ? `R$ ${Number(g.nu_valor).toFixed(2).replace('.',',')}` : "-"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center opacity-40 group-hover:opacity-100 transition-opacity gap-1">
                           <button 
                             onClick={() => startEdit(g)}
                             className="p-2 hover:bg-amber-400/10 text-neutral-500 hover:text-amber-400 rounded-lg transition-colors"
                             title="Editar Registro"
                           >
                             <Pencil className="w-4 h-4" />
                           </button>
                           <button 
                             onClick={() => handleDelete(g.co_seq_gasolina)}
                             disabled={processingId === g.co_seq_gasolina}
                             className="p-2 hover:bg-red-400/10 text-neutral-500 hover:text-red-400 rounded-lg transition-colors disabled:opacity-50"
                             title="Excluir Registro"
                           >
                             {processingId === g.co_seq_gasolina ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4" />}
                           </button>
                        </div>

                      </td>
                    </tr>
                  )
                })}

                {historico.length === 0 && !creating && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-neutral-500 bg-neutral-900/20">
                       <Fuel className="w-8 h-8 text-neutral-700 mx-auto mb-3" />
                       Nenhum registro histórico de gasolina encontrado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

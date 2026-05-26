"use client";

import { useState, useTransition } from "react";
import { 
  CarFront, Plus, Pencil, Trash2, Search,
  Check, X, AlertCircle, Loader2
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createVeiculo, updateVeiculo, deleteVeiculo } from "@/app/actions/veiculo.actions";

interface Veiculo {
  co_seq_veiculo: number;
  ds_marca: string | null;
  ds_modelo: string;
  nu_consumo: any; // Prisma Decimal
}

interface Props {
  veiculos: Veiculo[];
}

export function VeiculoClient({ veiculos }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  // States for Editing
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editMarca, setEditMarca] = useState("");
  const [editModelo, setEditModelo] = useState("");
  const [editConsumo, setEditConsumo] = useState("");

  // States for Creating
  const [creating, setCreating] = useState(false);
  const [newMarca, setNewMarca] = useState("");
  const [newModelo, setNewModelo] = useState("");
  const [newConsumo, setNewConsumo] = useState("");

  const filtered = veiculos.filter(
    (v) =>
      v.ds_modelo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.ds_marca && v.ds_marca.toLowerCase().includes(searchTerm.toLowerCase())) ||
      v.co_seq_veiculo.toString().includes(searchTerm)
  );

  async function handleDelete(id: number) {
    if (!confirm("Tem certeza que deseja excluir? Ordens relacionadas perderão essa ligação caso não tenha restrição no banco.")) return;
    setProcessingId(id);
    const res = await deleteVeiculo(id);
    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: "Veículo excluído com sucesso." });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: res.error });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  function startEdit(v: Veiculo) {
    setEditingId(v.co_seq_veiculo);
    setEditMarca(v.ds_marca || "");
    setEditModelo(v.ds_modelo);
    setEditConsumo(v.nu_consumo !== null && v.nu_consumo !== undefined ? v.nu_consumo.toString() : "");
  }

  async function handleSaveEdit() {
    if (!editModelo.trim()) return setFeedback({ type: "error", message: "Modelo é obrigatório." });
    setProcessingId(editingId);
    
    // Parse consumable as float/number
    const consumoNum = editConsumo.trim() ? parseFloat(editConsumo.replace(",", ".")) : null;

    const res = await updateVeiculo(editingId!, editMarca.trim() || null, editModelo.trim(), consumoNum);
    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: "Atualizado com sucesso!" });
      setEditingId(null);
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleCreate() {
    if (!newModelo.trim()) return setFeedback({ type: "error", message: "Modelo é obrigatório." });
    setProcessingId(-1);
    
    const consumoNum = newConsumo.trim() ? parseFloat(newConsumo.replace(",", ".")) : null;

    const res = await createVeiculo(newMarca.trim() || null, newModelo.trim(), consumoNum);
    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: "Criado com sucesso!" });
      setCreating(false);
      setNewMarca("");
      setNewModelo("");
      setNewConsumo("");
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[1100px] mx-auto space-y-6">
        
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
              <CarFront className="w-7 h-7 text-amber-500" />
              Veículos da Frota
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Gerencie carros e motos utilizados para calcular translados.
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
                 className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:ring-1 focus:ring-amber-500/50 outline-none"
               />
             </div>
             
             {!creating && (
               <button
                 onClick={() => setCreating(true)}
                 className="flex items-center justify-center gap-2 px-5 py-2 w-full md:w-auto bg-amber-600 hover:bg-amber-700 text-sm font-medium rounded-lg text-white transition-all whitespace-nowrap shadow-lg shadow-amber-900/20"
               >
                 <Plus className="w-4 h-4" />
                 Novo Veículo
               </button>
             )}
          </div>
        </div>

        {/* Table / Form */}
        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-800">
                  <th className="px-6 py-4 font-bold text-neutral-300 w-24">CÓDIGO</th>
                  <th className="px-6 py-4 font-bold text-neutral-300">MARCA</th>
                  <th className="px-6 py-4 font-bold text-neutral-300">MODELO</th>
                  <th className="px-6 py-4 font-bold text-neutral-300 w-32">CONSUMO (Km/L)</th>
                  <th className="px-6 py-4 font-bold text-neutral-300 w-28 text-center">AÇÕES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                
                {/* CREATE ROW */}
                {creating && (
                  <tr className="bg-amber-500/10">
                     <td className="px-6 py-4 text-center">
                        <span className="text-xs text-amber-500/60 font-medium">Auto</span>
                     </td>
                     <td className="px-4 py-3">
                        <input 
                           autoFocus
                           placeholder="Ex: Honda"
                           value={newMarca} 
                           onChange={e => setNewMarca(e.target.value)}
                           className="bg-neutral-950 border border-neutral-700 focus:border-amber-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                        />
                     </td>
                     <td className="px-4 py-3">
                        <input 
                           placeholder="Ex: Civic 2013"
                           value={newModelo} 
                           onChange={e => setNewModelo(e.target.value)}
                           className="bg-neutral-950 border border-neutral-700 focus:border-amber-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                        />
                     </td>
                     <td className="px-4 py-3">
                        <input 
                           placeholder="Ex: 11"
                           type="number"
                           step="0.01"
                           value={newConsumo} 
                           onChange={e => setNewConsumo(e.target.value)}
                           className="bg-neutral-950 border border-neutral-700 focus:border-amber-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                        />
                     </td>
                     <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                           <button onClick={handleCreate} disabled={processingId === -1} className="p-2 bg-amber-600 hover:bg-amber-700 rounded-md text-white transition-colors disabled:opacity-50">
                             {processingId === -1 ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4" />}
                           </button>
                           <button onClick={() => setCreating(false)} className="p-2 bg-neutral-700 hover:bg-neutral-600 rounded-md text-white transition-colors">
                             <X className="w-4 h-4" />
                           </button>
                        </div>
                     </td>
                  </tr>
                )}

                {filtered.map((v) => {
                  const isEditing = editingId === v.co_seq_veiculo;

                  if (isEditing) {
                    return (
                       <tr key={v.co_seq_veiculo} className="bg-neutral-800/40">
                         <td className="px-6 py-4">
                           <div className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-neutral-800 text-neutral-400 text-xs font-mono border border-neutral-700/50">
                             {v.co_seq_veiculo}
                           </div>
                         </td>
                         <td className="px-4 py-3">
                            <input 
                               placeholder="Marca"
                               value={editMarca} 
                               onChange={e => setEditMarca(e.target.value)}
                               className="bg-neutral-950 border border-neutral-700 focus:border-amber-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                            />
                         </td>
                         <td className="px-4 py-3">
                            <input 
                               placeholder="Modelo"
                               value={editModelo} 
                               onChange={e => setEditModelo(e.target.value)}
                               className="bg-neutral-950 border border-neutral-700 focus:border-amber-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                            />
                         </td>
                         <td className="px-4 py-3">
                            <input 
                               placeholder="Consumo"
                               type="number"
                               step="0.01"
                               value={editConsumo} 
                               onChange={e => setEditConsumo(e.target.value)}
                               className="bg-neutral-950 border border-neutral-700 focus:border-amber-500/50 rounded-md px-3 py-2 text-sm text-white w-full outline-none"
                            />
                         </td>
                         <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-2">
                               <button onClick={handleSaveEdit} disabled={processingId === v.co_seq_veiculo} className="p-2 bg-amber-600 hover:bg-amber-700 rounded-md text-white transition-colors disabled:opacity-50">
                                 {processingId === v.co_seq_veiculo ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4" />}
                               </button>
                               <button onClick={() => setEditingId(null)} className="p-2 bg-neutral-700 hover:bg-neutral-600 rounded-md text-white transition-colors">
                                 <X className="w-4 h-4" />
                               </button>
                            </div>
                         </td>
                       </tr>
                    );
                  }

                  return (
                    <tr key={v.co_seq_veiculo} className="hover:bg-neutral-800/40 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-neutral-800 text-neutral-400 text-xs font-mono border border-neutral-700/50">
                          {v.co_seq_veiculo}
                        </div>
                      </td>
                      <td className="px-6 py-4 font-medium text-neutral-300">
                        {v.ds_marca || "-"}
                      </td>
                      <td className="px-6 py-4 text-neutral-200 font-semibold">
                        {v.ds_modelo}
                      </td>
                      <td className="px-6 py-4 text-neutral-400 font-mono">
                        {v.nu_consumo !== null && v.nu_consumo !== undefined ? Number(v.nu_consumo).toString() : "-"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                           <button 
                             onClick={() => startEdit(v)}
                             className="p-2 hover:bg-amber-400/10 text-neutral-400 hover:text-amber-400 rounded-lg transition-colors"
                             title="Editar Veículo"
                           >
                             <Pencil className="w-4 h-4" />
                           </button>
                           <button 
                             onClick={() => handleDelete(v.co_seq_veiculo)}
                             disabled={processingId === v.co_seq_veiculo}
                             className="p-2 hover:bg-red-400/10 text-neutral-400 hover:text-red-400 rounded-lg transition-colors disabled:opacity-50"
                             title="Excluir Veículo"
                           >
                             {processingId === v.co_seq_veiculo ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4" />}
                           </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}

                {filtered.length === 0 && !creating && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-neutral-500 bg-neutral-900/20">
                       <CarFront className="w-8 h-8 text-neutral-700 mx-auto mb-3" />
                       Nenhum veículo encontrado.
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

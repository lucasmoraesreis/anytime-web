"use client";

import { useState, useTransition } from "react";
import { 
  FolderOpen, Folder, Trash2, Pencil, Plus, 
  Check, X, AlertTriangle, Loader2, AlertCircle, FileSystem, Bug
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createProblema, updateProblema, deleteProblema } from "@/app/actions/problema.actions";

interface CategoriaNode {
  co_seq_categoria_problema: number;
  ds_categoria_problema: string;
  co_categoria_problema: number | null;
  children: CategoriaNode[];
}

interface Props {
  categorias: CategoriaNode[];
}

export function ProblemaClient({ categorias }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [expandedCats, setExpandedCats] = useState<number[]>([]);
  
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  
  // editing state (works for both parent and child)
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");

  // creation state
  const [creatingParent, setCreatingParent] = useState(false);
  const [newParentName, setNewParentName] = useState("");
  
  const [creatingChildFor, setCreatingChildFor] = useState<number | null>(null);
  const [newChildName, setNewChildName] = useState("");

  const [saving, setSaving] = useState(false);

  function toggleExpand(id: number) {
    if (expandedCats.includes(id)) {
      setExpandedCats(expandedCats.filter(e => e !== id));
    } else {
      setExpandedCats([...expandedCats, id]);
    }
  }

  function openEdit(node: CategoriaNode) {
    setEditingId(node.co_seq_categoria_problema);
    setEditingName(node.ds_categoria_problema);
  }

  async function handleSaveEdit() {
    if (!editingId || !editingName.trim()) return;
    setSaving(true);
    const res = await updateProblema(editingId, editingName);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Atualizado com sucesso!" });
      setEditingId(null);
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleCreateParent() {
    if (!newParentName.trim()) return;
    setSaving(true);
    const res = await createProblema(newParentName);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Categoria criada!" });
      setCreatingParent(false);
      setNewParentName("");
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleCreateChild(parentId: number) {
    if (!newChildName.trim()) return;
    setSaving(true);
    const res = await createProblema(newChildName, parentId);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Subcategoria criada!" });
      setCreatingChildFor(null);
      setNewChildName("");
      if (!expandedCats.includes(parentId)) {
        setExpandedCats([...expandedCats, parentId]);
      }
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleDelete(id: number) {
    if (!confirm("Tem certeza que deseja excluir esta classificação?")) return;
    setSaving(true);
    const res = await deleteProblema(id);
    setSaving(false);
    if (res.success) {
      setFeedback({ type: "success", message: "Excluído com sucesso!" });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[900px] mx-auto space-y-6">
        
        {/* Feedback Alert */}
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
              <Bug className="w-7 h-7 text-indigo-400" />
              Categorias de Problema
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Organização hierárquica das ocorrências mapeadas no sistema.
            </p>
          </div>
          <button
            onClick={() => setCreatingParent(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all shadow-lg shadow-indigo-600/20 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Nova Categoria Pai
          </button>
        </div>

        {/* Create Root Category Form */}
        {creatingParent && (
          <div className="bg-neutral-800/60 border border-indigo-500/30 rounded-xl p-5 flex items-center gap-3 animate-in fade-in zoom-in-95">
             <Folder className="w-5 h-5 text-indigo-400 shrink-0" />
             <input
               autoFocus
               type="text"
               placeholder="Nome da Categoria Pai (Ex: Hardware, Software, Rede...)"
               value={newParentName}
               onChange={(e) => setNewParentName(e.target.value)}
               className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2 text-sm text-white focus:ring-1 focus:ring-indigo-500/50 outline-none"
               onKeyDown={(e) => e.key === "Enter" && handleCreateParent()}
             />
             <button onClick={() => setCreatingParent(false)} className="p-2.5 text-neutral-400 hover:text-white bg-neutral-800 rounded-lg">
                <X className="w-4 h-4" />
             </button>
             <button
               onClick={handleCreateParent}
               disabled={saving || !newParentName.trim()}
               className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-lg flex items-center gap-2 disabled:opacity-50"
             >
               {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4"/>}
               Salvar
             </button>
          </div>
        )}

        {/* Categories List */}
        <div className="space-y-4">
          {categorias.map((cat) => {
             const isExpanded = expandedCats.includes(cat.co_seq_categoria_problema);
             const isEditingCat = editingId === cat.co_seq_categoria_problema;
             const hasChildren = cat.children.length > 0;

             return (
               <div key={cat.co_seq_categoria_problema} className="bg-neutral-900/50 border border-neutral-800 rounded-xl overflow-hidden transition-all duration-300">
                  
                  {/* CATEGORY ROW (PARENT) */}
                  <div className={`group flex items-center justify-between p-4 hover:bg-neutral-800/80 transition-colors ${isExpanded ? 'bg-neutral-800/50' : ''}`}>
                     <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => toggleExpand(cat.co_seq_categoria_problema)}>
                        <div className={`p-2 rounded-lg transition-colors ${isExpanded ? "bg-indigo-500/20 text-indigo-400" : "bg-neutral-800 text-neutral-400"}`}>
                          {isExpanded ? <FolderOpen className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
                        </div>
                        
                        {isEditingCat ? (
                           <div className="flex-1 flex gap-2" onClick={e => e.stopPropagation()}>
                             <input 
                               autoFocus
                               value={editingName} 
                               onChange={e => setEditingName(e.target.value)}
                               onKeyDown={e => e.key === "Enter" && handleSaveEdit()}
                               className="bg-neutral-950 border border-neutral-700 rounded-md px-3 py-1.5 text-sm text-white w-full max-w-sm"
                             />
                             <button onClick={handleSaveEdit} disabled={saving} className="p-1.5 bg-indigo-600 rounded text-white hover:bg-indigo-700">
                                <Check className="w-4 h-4"/>
                             </button>
                             <button onClick={() => setEditingId(null)} className="p-1.5 bg-neutral-700 rounded text-neutral-300 hover:bg-neutral-600">
                                <X className="w-4 h-4"/>
                             </button>
                           </div>
                        ) : (
                           <div className="flex items-center gap-3 flex-1">
                             <div className="w-6 h-6 rounded flex items-center justify-center bg-neutral-800 border border-neutral-700 text-[10px] font-mono text-neutral-400 shrink-0">
                               {cat.co_seq_categoria_problema}
                             </div>
                             <span className={`font-semibold transition-colors ${isExpanded ? 'text-white' : 'text-neutral-300'}`}>
                               {cat.ds_categoria_problema}
                             </span>
                             <span className="text-[10px] uppercase font-bold tracking-widest text-neutral-500 bg-neutral-800 px-2 py-0.5 rounded-full ml-2">
                               {cat.children.length} {cat.children.length === 1 ? 'Subitem' : 'Subitens'}
                             </span>
                           </div>
                        )}
                     </div>

                     {!isEditingCat && (
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                           <button onClick={(e) => { e.stopPropagation(); setCreatingChildFor(cat.co_seq_categoria_problema); }} className="p-1.5 text-neutral-400 hover:text-indigo-400 hover:bg-indigo-400/10 rounded" title="Adicionar Subcategoria">
                             <Plus className="w-4 h-4" />
                           </button>
                           <button onClick={(e) => { e.stopPropagation(); openEdit(cat); }} className="p-1.5 text-neutral-400 hover:text-amber-400 hover:bg-amber-400/10 rounded" title="Editar">
                             <Pencil className="w-4 h-4" />
                           </button>
                           <button onClick={(e) => { e.stopPropagation(); handleDelete(cat.co_seq_categoria_problema); }} className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-red-400/10 rounded" title="Excluir">
                             <Trash2 className="w-4 h-4" />
                           </button>
                        </div>
                     )}
                  </div>

                  {/* CHILDREN ROWS */}
                  {isExpanded && (
                     <div className="bg-neutral-900 border-t border-neutral-800 p-2">
                       {cat.children.length === 0 && creatingChildFor !== cat.co_seq_categoria_problema && (
                         <div className="p-4 text-center text-sm text-neutral-500 select-none">
                           Nenhuma subcategoria vinculada.
                         </div>
                       )}

                       <div className="space-y-1">
                          {cat.children.map(child => {
                            const isEditingChild = editingId === child.co_seq_categoria_problema;
                            return (
                              <div key={child.co_seq_categoria_problema} className="flex items-center justify-between p-2.5 pl-10 hover:bg-neutral-800/40 rounded-lg group transition-colors">
                                 {isEditingChild ? (
                                    <div className="flex-1 flex gap-2">
                                       <div className="w-5 h-5 rounded ml-2 border-l-2 border-b-2 border-neutral-700/50 -mt-6 opacity-30 shrink-0"/>
                                       <input 
                                         autoFocus
                                         value={editingName} 
                                         onChange={e => setEditingName(e.target.value)}
                                         onKeyDown={e => e.key === "Enter" && handleSaveEdit()}
                                         className="flex-1 bg-neutral-950 border border-neutral-700 rounded-md px-3 py-1.5 text-sm text-white"
                                       />
                                       <button onClick={handleSaveEdit} disabled={saving} className="p-1.5 bg-indigo-600 rounded text-white hover:bg-indigo-700">
                                         <Check className="w-4 h-4"/>
                                       </button>
                                       <button onClick={() => setEditingId(null)} className="p-1.5 bg-neutral-700 rounded text-neutral-300 hover:bg-neutral-600">
                                         <X className="w-4 h-4"/>
                                       </button>
                                    </div>
                                 ) : (
                                    <>
                                       <div className="flex items-center gap-3">
                                          {/* Hierarchical Connecting Line simulation */}
                                          <div className="w-5 h-5 rounded border-l-2 border-b-2 border-neutral-700/50 -mt-5 opacity-70 shrink-0"/>
                                          <div className="w-5 h-5 rounded flex items-center justify-center bg-neutral-800 border border-neutral-700 text-[9px] font-mono text-neutral-500 shrink-0">
                                            {child.co_seq_categoria_problema}
                                          </div>
                                          <span className="text-sm text-neutral-300">{child.ds_categoria_problema}</span>
                                       </div>
                                       <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                          <button onClick={() => openEdit(child)} className="p-1.5 text-neutral-500 hover:text-amber-400 hover:bg-amber-400/10 rounded">
                                            <Pencil className="w-3.5 h-3.5" />
                                          </button>
                                          <button onClick={() => handleDelete(child.co_seq_categoria_problema)} className="p-1.5 text-neutral-500 hover:text-red-400 hover:bg-red-400/10 rounded">
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                       </div>
                                    </>
                                 )}
                              </div>
                            );
                          })}

                          {/* CREATE CHILD FORM */}
                          {creatingChildFor === cat.co_seq_categoria_problema && (
                             <div className="flex items-center gap-2 p-2.5 pl-10 bg-indigo-500/5 border border-indigo-500/20 rounded-lg mt-2">
                                <div className="w-5 h-5 rounded border-l-2 border-b-2 border-indigo-500/30 -mt-6 shrink-0"/>
                                <input 
                                  autoFocus
                                  placeholder="Nova Subcategoria..."
                                  value={newChildName} 
                                  onChange={e => setNewChildName(e.target.value)}
                                  onKeyDown={e => e.key === "Enter" && handleCreateChild(cat.co_seq_categoria_problema)}
                                  className="flex-1 bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-md px-3 py-1.5 text-sm text-white outline-none"
                                />
                                <button onClick={() => handleCreateChild(cat.co_seq_categoria_problema)} disabled={saving || !newChildName.trim()} className="p-1.5 bg-indigo-600 rounded text-white hover:bg-indigo-700 disabled:opacity-50">
                                  {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4"/>}
                                </button>
                                <button onClick={() => setCreatingChildFor(null)} className="p-1.5 bg-neutral-700 rounded text-neutral-300 hover:bg-neutral-600">
                                  <X className="w-4 h-4"/>
                                </button>
                             </div>
                          )}
                       </div>
                     </div>
                  )}

               </div>
             );
          })}
        </div>

        {categorias.length === 0 && !creatingParent && (
          <div className="py-20 text-center border border-dashed border-neutral-700 rounded-2xl text-neutral-500 bg-neutral-900/30">
             <Bug className="w-12 h-12 text-neutral-700 mx-auto mb-3" />
             <p>Nenhuma categoria de problemas cadastrada.</p>
             <p className="text-sm mt-1">Comece criando uma nova categoria pai.</p>
          </div>
        )}

      </div>
    </div>
  );
}

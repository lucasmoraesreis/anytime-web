"use client";

import { useState, useTransition } from "react";
import { 
  Building2, Plus, Pencil, Trash2, Search,
  AlertCircle, Loader2
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toggleFornecedorStatus } from "@/app/actions/fornecedor.actions";

interface Fornecedor {
  id: number;
  nome: string;
  endereco: string;
}

interface Props {
  fornecedores: Fornecedor[];
}

export function FornecedorClient({ fornecedores }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  const filtered = fornecedores.filter(
    (f) =>
      f.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.id.toString().includes(searchTerm)
  );

  async function handleRemoveStatus(id: number) {
    if (!confirm("Isso não apagará a empresa, apenas removerá o status de Fornecedor. Continuar?")) return;
    setProcessingId(id);
    const res = await toggleFornecedorStatus(id, true);
    setProcessingId(null);
    if (res.success) {
      setFeedback({ type: "success", message: "Status de fornecedor removido." });
      startTransition(() => router.refresh());
    } else {
      setFeedback({ type: "error", message: `Erro: ${res.error}` });
    }
    setTimeout(() => setFeedback(null), 4000);
  }

  function handleEdit() {
    alert("Redirecionando para o cadastro de Pessoas Jurídicas (Clientes). O Fornecedor é uma Pessoa Jurídica com flag de fornecimento.");
    router.push('/dashboard/clientes');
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
              <Building2 className="w-7 h-7 text-emerald-400" />
              Fornecedores Cadastrados
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Lista de Pessoas Jurídicas marcadas como fornecedoras do sistema.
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
                 className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:ring-1 focus:ring-emerald-500/50 outline-none"
               />
             </div>
             
             <button
               onClick={() => {
                 alert("Redirecionando para Clientes. Crie uma nova Pessoa Jurídica e marque a opção 'É Fornecedor'.");
                 router.push('/dashboard/clientes');
               }}
               className="flex items-center justify-center gap-2 px-5 py-2 w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-sm font-medium rounded-lg text-white transition-all whitespace-nowrap"
             >
               <Plus className="w-4 h-4" />
               Novo Fornecedor
             </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-800">
                  <th className="px-6 py-4 font-bold text-neutral-300 w-24">CÓDIGO</th>
                  <th className="px-6 py-4 font-bold text-neutral-300">NOME</th>
                  <th className="px-6 py-4 font-bold text-neutral-300">ENDEREÇO</th>
                  <th className="px-6 py-4 font-bold text-neutral-300 w-24 text-center">AÇÕES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filtered.map((f) => (
                  <tr key={f.id} className="hover:bg-neutral-800/40 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center justify-center px-2 py-1 rounded-md bg-neutral-800 text-neutral-400 text-xs font-mono border border-neutral-700/50">
                        {f.id}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-neutral-200">
                      {f.nome}
                    </td>
                    <td className="px-6 py-4 text-neutral-400 truncate max-w-[300px]" title={f.endereco}>
                      {f.endereco || "-"}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                         <button 
                           onClick={handleEdit}
                           className="p-2 hover:bg-amber-400/10 text-neutral-400 hover:text-amber-400 rounded-lg transition-colors"
                           title="Editar Fornecedor"
                         >
                           <Pencil className="w-4 h-4" />
                         </button>
                         <button 
                           onClick={() => handleRemoveStatus(f.id)}
                           disabled={processingId === f.id}
                           className="p-2 hover:bg-red-400/10 text-neutral-400 hover:text-red-400 rounded-lg transition-colors disabled:opacity-50"
                           title="Remover Status de Fornecedor"
                         >
                           {processingId === f.id ? <Loader2 className="w-4 h-4 animate-spin"/> : <Trash2 className="w-4 h-4" />}
                         </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-neutral-500 bg-neutral-900/20">
                       <Building2 className="w-8 h-8 text-neutral-700 mx-auto transform -rotate-12 mb-3" />
                       Nenhum fornecedor encontrado no sistema.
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

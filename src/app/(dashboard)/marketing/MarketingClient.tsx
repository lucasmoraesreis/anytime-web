'use client';

import { useState } from 'react';
import { useFormStatus } from 'react-dom';
import { sendMarketingEmail } from '@/app/actions/marketing.actions';
import { useToast } from '@/hooks/use-toast';
import { Send, CheckCircle2, Users, Briefcase, Mail } from 'lucide-react';

interface Target {
  id: string;
  label: string;
  email: string;
  type: 'client' | 'tech';
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`mt-4 inline-flex items-center justify-center gap-2 rounded-md transition-colors px-6 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 disabled:pointer-events-none disabled:opacity-50
        ${pending ? 'bg-zinc-800 text-zinc-400' : 'bg-emerald-600 text-white hover:bg-emerald-700'}
      `}
    >
      <Send className="h-4 w-4" />
      {pending ? 'Enviando em lote...' : 'Disparar E-mails'}
    </button>
  );
}

export default function MarketingClient({ initialTargets }: { initialTargets: Target[] }) {
  const { toast } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<'all' | 'client' | 'tech'>('all');

  const filteredTargets = initialTargets.filter(t => filter === 'all' || t.type === filter);

  const handleSelectAll = () => {
    if (selectedIds.length === filteredTargets.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredTargets.map(t => t.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const actionHandler = async (formData: FormData) => {
    if (selectedIds.length === 0) {
      toast({
        title: "Erro",
        description: "Selecione pelo menos um destinatário válido.",
        variant: "destructive",
      });
      return;
    }

    selectedIds.forEach(id => formData.append('targets', id));

    const result = await sendMarketingEmail(formData);
    
    if (result.success) {
      toast({
        title: "Sucesso!",
        description: result.message,
        className: "bg-emerald-600 text-white border-none",
      });
      setSelectedIds([]); // Reseta após envio
      // Não resetar os inputs caso a pessoa queira fazer novo envio manual e só mudou destinatário
    } else {
      toast({
        title: "Erro no envio",
        description: result.error,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Marketing / Mala Direta</h2>
          <p className="text-zinc-500">Envie e-mails em massa para Funcionários e Clientes.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        {/* Editor Form */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 shadow-sm">
          <form action={actionHandler} className="space-y-4">
            <div>
              <label htmlFor="subject" className="block text-sm font-medium text-zinc-300 mb-1">
                Assunto do E-mail
              </label>
              <input
                type="text"
                id="subject"
                name="subject"
                required
                placeholder="Ex: Novo Lançamento: Portal do Cliente"
                className="flex h-9 w-full rounded-md border border-zinc-700 bg-zinc-800/50 px-3 py-1 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500"
              />
            </div>

            <div>
              <label htmlFor="body" className="block text-sm font-medium text-zinc-300 mb-1">
                Corpo do E-mail (HTML permitido)
              </label>
              <p className="text-xs text-zinc-500 mb-2">As tags &lt;br&gt; funcionam para pular linha. Use &lt;b&gt; para negrito.</p>
              <textarea
                id="body"
                name="body"
                required
                rows={12}
                placeholder="Ex:\n<p>Olá cliente,</p>\n<p>Temos novidades <b>incríveis!</b></p>"
                className="flex w-full rounded-md border border-zinc-700 bg-zinc-800/50 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 min-h-[250px] resize-y"
              ></textarea>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex justify-between items-center">
              <div className="text-sm text-zinc-400">
                {selectedIds.length} {selectedIds.length === 1 ? 'destinatário selecionado' : 'destinatários selecionados'}.
              </div>
              <SubmitButton />
            </div>
          </form>
        </div>

        {/* Target List */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 flex flex-col max-h-[600px]">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-zinc-100 mb-2 flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-500" />
              Destinatários 
            </h3>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setFilter('all')}
                className={`text-xs px-2 py-1 rounded-md transition-colors ${filter === 'all' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Todos
              </button>
              <button 
                onClick={() => setFilter('client')}
                className={`text-xs px-2 py-1 rounded-md transition-colors ${filter === 'client' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Clientes
              </button>
              <button 
                onClick={() => setFilter('tech')}
                className={`text-xs px-2 py-1 rounded-md transition-colors ${filter === 'tech' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                Colaboradores
              </button>
            </div>
          </div>

          <div className="flex justify-between items-center mb-2 px-1">
            <span className="text-xs font-semibold text-zinc-500">{filteredTargets.length} encontrados</span>
            <button 
              onClick={handleSelectAll}
              className="text-xs text-emerald-500 hover:text-emerald-400 font-medium"
            >
              {selectedIds.length === filteredTargets.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
            </button>
          </div>

          <div className="overflow-y-auto pr-2 space-y-2 flex-1 scrollbar-thin scrollbar-thumb-zinc-700">
            {filteredTargets.map(t => (
              <div 
                key={t.id} 
                onClick={() => toggleSelect(t.id)}
                className={`p-3 rounded-md border flex items-start gap-3 cursor-pointer transition-colors ${
                  selectedIds.includes(t.id) 
                  ? 'bg-zinc-800/80 border-emerald-500/50' 
                  : 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800/40'
                }`}
              >
                <div className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 flex-none border ${
                  selectedIds.includes(t.id) ? 'bg-emerald-600 border-emerald-600' : 'border-zinc-600'
                }`}>
                   {selectedIds.includes(t.id) && <CheckCircle2 className="w-3 h-3 text-white" />}
                </div>

                <div className="overflow-hidden">
                  <div className="text-xs font-medium text-zinc-200 truncate flex items-center gap-1.5">
                    {t.type === 'client' ? <Briefcase className="w-3 h-3 text-emerald-500/70" /> : <Users className="w-3 h-3 text-blue-500/70" />}
                    {t.label}
                  </div>
                  <div className="text-xs text-zinc-500 truncate mt-0.5 flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    {t.email}
                  </div>
                </div>
              </div>
            ))}

            {filteredTargets.length === 0 && (
              <div className="text-center py-6 text-zinc-500 text-sm">
                Nenhum destinatário encontrado neste filtro.
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

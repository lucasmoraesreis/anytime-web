'use client';

import { useState, useTransition } from 'react';
import { getProposals, upsertProposal, deleteProposal } from '@/app/actions/proposals.actions';
import { 
  FileCheck2, Plus, Search, Trash2, Edit2, Loader2, 
  Calendar, User, DollarSign, FileText, CheckCircle2, 
  Clock, XCircle, Printer
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ProposalsClient({ 
  initialProposals, 
  clientes 
}: { 
  initialProposals: any[], 
  clientes: any[] 
}) {
  const { toast } = useToast();
  const [proposals, setProposals] = useState(initialProposals);
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  const [formData, setFormData] = useState({
    co_seq_proposta: '',
    co_cliente: '',
    no_cliente_avulso: '',
    ds_equipamento: '',
    ds_servico: '',
    nu_valor: '',
    dt_validade: '',
    st_status: 'Pendente'
  });

  const filtered = proposals.filter(p => 
    p.ds_equipamento.toLowerCase().includes(search.toLowerCase()) ||
    (p.cliente?.no_fantasia || p.no_cliente_avulso || '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await upsertProposal(formData);
      if (res.success) {
        toast({ title: 'Sucesso', description: 'Proposta salva com sucesso!', className: "bg-emerald-600 text-white border-none" });
        setIsModalOpen(false);
        const updated = await getProposals();
        if (updated.success) setProposals(updated.proposals);
      } else {
        toast({ title: 'Erro', description: res.error, variant: 'destructive' });
      }
    });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Excluir esta proposta?")) return;
    const res = await deleteProposal(id);
    if (res.success) {
      toast({ title: 'Excluído', description: 'Proposta removida.' });
      const updated = await getProposals();
      if (updated.success) setProposals(updated.proposals);
    }
  };

  const openEdit = (p: any) => {
    setFormData({
      co_seq_proposta: String(p.co_seq_proposta),
      co_cliente: String(p.co_cliente || ''),
      no_cliente_avulso: p.no_cliente_avulso || '',
      ds_equipamento: p.ds_equipamento,
      ds_servico: p.ds_servico || '',
      nu_valor: String(p.nu_valor),
      dt_validade: p.dt_validade ? p.dt_validade.split('T')[0] : '',
      st_status: p.st_status
    });
    setIsModalOpen(true);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Pendente': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'Aprovado': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'Recusado': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-neutral-800 text-neutral-400';
    }
  };

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white flex items-center gap-3">
            <FileCheck2 className="w-10 h-10 text-blue-500" />
            Propostas <span className="text-blue-500">Rápidas</span>
          </h1>
          <p className="text-neutral-500 text-xs uppercase tracking-[0.2em] font-bold mt-1">
            Orçamentos e negociações ágeis
          </p>
        </div>

        <button 
          onClick={() => {
            setFormData({ co_seq_proposta: '', co_cliente: '', no_cliente_avulso: '', ds_equipamento: '', ds_servico: '', nu_valor: '', dt_validade: '', st_status: 'Pendente' });
            setIsModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-2xl font-bold uppercase text-xs tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-blue-600/20 active:scale-95"
        >
          <Plus className="w-4 h-4" /> Nova Proposta
        </button>
      </div>

      <div className="flex gap-4 items-center bg-neutral-900/50 p-2 rounded-2xl border border-neutral-800">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
          <input 
            type="text" 
            placeholder="Buscar por cliente ou equipamento..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-transparent border-none focus:ring-0 pl-12 pr-4 py-3 text-sm text-white placeholder:text-neutral-600 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(p => (
          <div key={p.co_seq_proposta} className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 hover:border-blue-500/30 transition-all group relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 flex gap-2">
               <a href={`/api/pdf/proposta?id=${p.co_seq_proposta}`} target="_blank" rel="noreferrer" className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-xl transition-colors"><Printer className="w-3.5 h-3.5 text-neutral-400" /></a>
               <button onClick={() => openEdit(p)} className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-xl transition-colors"><Edit2 className="w-3.5 h-3.5 text-neutral-400" /></button>
               <button onClick={() => handleDelete(p.co_seq_proposta)} className="p-2 bg-neutral-800 hover:bg-red-900/40 rounded-xl transition-colors"><Trash2 className="w-3.5 h-3.5 text-neutral-400 group-hover:text-red-400" /></button>
            </div>

            <div className="space-y-4">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusStyle(p.st_status)}`}>
                 {p.st_status === 'Pendente' && <Clock className="w-3 h-3" />}
                 {p.st_status === 'Aprovado' && <CheckCircle2 className="w-3 h-3" />}
                 {p.st_status === 'Recusado' && <XCircle className="w-3 h-3" />}
                 {p.st_status}
              </div>

              <div>
                <h3 className="text-lg font-bold text-white leading-tight group-hover:text-blue-400 transition-colors">
                  {p.ds_equipamento}
                </h3>
                <p className="text-xs text-neutral-400 flex items-center gap-1.5 mt-1">
                  <User className="w-3 h-3" /> {p.cliente?.no_fantasia || p.no_cliente_avulso || '—'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                 <div className="p-3 bg-black/40 rounded-2xl border border-neutral-800/50">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mb-1">Valor</p>
                    <p className="text-sm font-black text-white">R$ {parseFloat(p.nu_valor).toLocaleString('pt-BR')}</p>
                 </div>
                 <div className="p-3 bg-black/40 rounded-2xl border border-neutral-800/50">
                    <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mb-1">Validade</p>
                    <p className="text-sm text-neutral-300">
                      {p.dt_validade ? new Date(p.dt_validade).toLocaleDateString('pt-BR') : '—'}
                    </p>
                 </div>
              </div>

              <div className="text-xs text-neutral-400 italic line-clamp-2">
                 {p.ds_servico}
              </div>

              <div className="pt-2 text-[10px] text-neutral-600 font-mono text-right">
                 Criada em {new Date(p.dt_criacao).toLocaleDateString('pt-BR')}
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
           <div className="col-span-full py-20 text-center space-y-4">
              <div className="w-20 h-20 bg-neutral-900 border border-neutral-800 rounded-full flex items-center justify-center mx-auto">
                 <FileText className="w-10 h-10 text-neutral-700" />
              </div>
              <p className="text-neutral-500 text-sm">Nenhuma proposta encontrada.</p>
           </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-[2.5rem] w-full max-w-lg p-8 shadow-2xl zoom-in-95 animate-in">
            <h2 className="text-2xl font-black text-white mb-6 uppercase tracking-tight">
              {formData.co_seq_proposta ? 'Editar Proposta' : 'Nova Proposta Rápida'}
            </h2>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Vincular Cliente</label>
                  <select 
                    value={formData.co_cliente}
                    onChange={e => setFormData({...formData, co_cliente: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50 transition-all"
                  >
                    <option value="">Cliente Avulso (Não cadastrado)</option>
                    {clientes.map(c => (
                      <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>{c.no_fantasia || c.no_razao_social}</option>
                    ))}
                  </select>
                </div>

                {!formData.co_cliente && (
                   <div className="space-y-1.5 md:col-span-2">
                    <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Nome do Cliente Avulso *</label>
                    <input 
                      required={!formData.co_cliente}
                      value={formData.no_cliente_avulso}
                      onChange={e => setFormData({...formData, no_cliente_avulso: e.target.value})}
                      placeholder="Nome completo do cliente"
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50 transition-all"
                    />
                  </div>
                )}

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Equipamento *</label>
                  <input 
                    required
                    value={formData.ds_equipamento}
                    onChange={e => setFormData({...formData, ds_equipamento: e.target.value})}
                    placeholder="Ex: Formatação + Backup"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50 transition-all"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Descrição do Serviço</label>
                  <textarea 
                    value={formData.ds_servico}
                    onChange={e => setFormData({...formData, ds_servico: e.target.value})}
                    rows={2}
                    placeholder="Detalhes do que será feito..."
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50 transition-all resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Valor (R$) *</label>
                  <input 
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.nu_valor}
                    onChange={e => setFormData({...formData, nu_valor: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Válido Até</label>
                  <input 
                    type="date"
                    value={formData.dt_validade}
                    onChange={e => setFormData({...formData, dt_validade: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white [color-scheme:dark] outline-none focus:border-blue-500/50 transition-all"
                  />
                </div>
                
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Status</label>
                  <select 
                    value={formData.st_status}
                    onChange={e => setFormData({...formData, st_status: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500/50 transition-all"
                  >
                    <option value="Pendente">Pendente</option>
                    <option value="Aprovado">Aprovado</option>
                    <option value="Recusado">Recusado</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                 <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-6 py-4 rounded-2xl font-bold uppercase text-[10px] tracking-widest bg-neutral-800 text-neutral-400 hover:text-white transition-all"
                 >
                   Cancelar
                 </button>
                 <button 
                  type="submit"
                  disabled={isPending}
                  className="flex-1 px-6 py-4 rounded-2xl font-bold uppercase text-[10px] tracking-widest bg-blue-600 text-white hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 disabled:opacity-50"
                 >
                   {isPending ? 'Gerando...' : 'Salvar Proposta'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

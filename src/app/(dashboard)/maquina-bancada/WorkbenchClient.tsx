'use client';

import { useState, useEffect, useTransition } from 'react';
import { getWorkbenchMachines, upsertWorkbenchMachine, deleteWorkbenchMachine } from '@/app/actions/workbench.actions';
import { getClientes } from '@/app/actions/system.actions';
import { getSession } from '@/lib/session';
import { 
  Wrench, Plus, Search, Filter, MoreVertical, 
  Trash2, Edit2, Loader2, Calendar, User, 
  Monitor, AlertCircle, CheckCircle2, Clock
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function WorkbenchClient({ 
  initialMachines, 
  clientes,
  tecnicos 
}: { 
  initialMachines: any[], 
  clientes: any[],
  tecnicos: any[]
}) {
  const { toast } = useToast();
  const [machines, setMachines] = useState(initialMachines);
  const [isPending, startTransition] = useTransition();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  const [formData, setFormData] = useState({
    co_seq_maquina: '',
    co_cliente: '',
    ds_equipamento: '',
    ds_problema: '',
    st_status: 'Aguardando',
    co_responsavel: ''
  });

  const filtered = machines.filter(m => 
    m.ds_equipamento.toLowerCase().includes(search.toLowerCase()) ||
    m.cliente?.no_razao_social?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await upsertWorkbenchMachine(formData);
      if (res.success) {
        toast({ title: 'Sucesso', description: 'Registro de bancada salvo.', className: "bg-emerald-600 text-white border-none" });
        setIsModalOpen(false);
        const updated = await getWorkbenchMachines();
        if (updated.success) setMachines(updated.machines);
      } else {
        toast({ title: 'Erro', description: res.error, variant: 'destructive' });
      }
    });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Excluir este registro?")) return;
    const res = await deleteWorkbenchMachine(id);
    if (res.success) {
      toast({ title: 'Excluído', description: 'Registro removido.' });
      const updated = await getWorkbenchMachines();
      if (updated.success) setMachines(updated.machines);
    }
  };

  const openEdit = (m: any) => {
    setFormData({
      co_seq_maquina: String(m.co_seq_maquina),
      co_cliente: String(m.co_cliente || ''),
      ds_equipamento: m.ds_equipamento,
      ds_problema: m.ds_problema || '',
      st_status: m.st_status,
      co_responsavel: String(m.co_responsavel || '')
    });
    setIsModalOpen(true);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Aguardando': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      case 'Em Análise': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'Consertado': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'Entregue': return 'bg-neutral-500/10 text-neutral-400 border-neutral-500/20';
      default: return 'bg-neutral-800 text-neutral-400';
    }
  };

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white flex items-center gap-3">
            <Wrench className="w-10 h-10 text-emerald-500" />
            Máquina de <span className="text-emerald-500">Bancada</span>
          </h1>
          <p className="text-neutral-500 text-xs uppercase tracking-[0.2em] font-bold mt-1">
            Gestão de equipamentos em laboratório
          </p>
        </div>

        <button 
          onClick={() => {
            setFormData({ co_seq_maquina: '', co_cliente: '', ds_equipamento: '', ds_problema: '', st_status: 'Aguardando', co_responsavel: '' });
            setIsModalOpen(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold uppercase text-xs tracking-widest flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20 active:scale-95"
        >
          <Plus className="w-4 h-4" /> Entrada de Equipamento
        </button>
      </div>

      <div className="flex gap-4 items-center bg-neutral-900/50 p-2 rounded-2xl border border-neutral-800">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
          <input 
            type="text" 
            placeholder="Buscar por equipamento ou cliente..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-transparent border-none focus:ring-0 pl-12 pr-4 py-3 text-sm text-white placeholder:text-neutral-600 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(m => (
          <div key={m.co_seq_maquina} className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 hover:border-emerald-500/30 transition-all group relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 flex gap-2">
               <button onClick={() => openEdit(m)} className="p-2 bg-neutral-800 hover:bg-neutral-700 rounded-xl transition-colors"><Edit2 className="w-3.5 h-3.5 text-neutral-400" /></button>
               <button onClick={() => handleDelete(m.co_seq_maquina)} className="p-2 bg-neutral-800 hover:bg-red-900/40 rounded-xl transition-colors"><Trash2 className="w-3.5 h-3.5 text-neutral-400 group-hover:text-red-400" /></button>
            </div>

            <div className="space-y-4">
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusStyle(m.st_status)}`}>
                 {m.st_status === 'Aguardando' && <Clock className="w-3 h-3" />}
                 {m.st_status === 'Em Análise' && <AlertCircle className="w-3 h-3" />}
                 {m.st_status === 'Consertado' && <CheckCircle2 className="w-3 h-3" />}
                 {m.st_status}
              </div>

              <div>
                <h3 className="text-lg font-bold text-white leading-tight group-hover:text-emerald-400 transition-colors">
                  {m.ds_equipamento}
                </h3>
                <p className="text-xs text-neutral-400 flex items-center gap-1.5 mt-1">
                  <User className="w-3 h-3" /> {m.cliente?.no_fantasia || m.cliente?.no_razao_social || 'Cliente Avulso'}
                </p>
              </div>

              <div className="p-3 bg-black/40 rounded-2xl border border-neutral-800/50">
                 <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mb-1">Problema Relatado</p>
                 <p className="text-sm text-neutral-300 line-clamp-2">{m.ds_problema || 'Não informado'}</p>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-2">
                 <div className="flex items-center gap-1.5 text-neutral-500">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(m.dt_entrada).toLocaleDateString('pt-BR')}
                 </div>
                 <div className="flex items-center gap-1.5 text-neutral-400">
                    <div className="w-5 h-5 bg-neutral-800 rounded-full flex items-center justify-center text-[9px] font-bold">
                       {m.responsavel?.pessoa?.no_pessoa?.[0] || '?'}
                    </div>
                    {m.responsavel?.pessoa?.no_pessoa || 'Sem técnico'}
                 </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-neutral-900 border border-neutral-800 rounded-[2.5rem] w-full max-w-lg p-8 shadow-2xl zoom-in-95 animate-in">
            <h2 className="text-2xl font-black text-white mb-6 uppercase tracking-tight">
              {formData.co_seq_maquina ? 'Editar Registro' : 'Entrada em Bancada'}
            </h2>
            
            <form onSubmit={handleSave} className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Cliente</label>
                <select 
                  value={formData.co_cliente}
                  onChange={e => setFormData({...formData, co_cliente: e.target.value})}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-emerald-500/50 transition-all"
                >
                  <option value="">Selecione o cliente...</option>
                  {clientes.map(c => (
                    <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>{c.no_fantasia || c.no_razao_social}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Equipamento *</label>
                <input 
                  required
                  value={formData.ds_equipamento}
                  onChange={e => setFormData({...formData, ds_equipamento: e.target.value})}
                  placeholder="Ex: Notebook Dell G15"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-emerald-500/50 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Problema / Observação</label>
                <textarea 
                  value={formData.ds_problema}
                  onChange={e => setFormData({...formData, ds_problema: e.target.value})}
                  rows={3}
                  placeholder="Descreva o problema relatado..."
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-emerald-500/50 transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Status</label>
                  <select 
                    value={formData.st_status}
                    onChange={e => setFormData({...formData, st_status: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-emerald-500/50 transition-all"
                  >
                    <option value="Aguardando">Aguardando</option>
                    <option value="Em Análise">Em Análise</option>
                    <option value="Consertado">Consertado</option>
                    <option value="Entregue">Entregue</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 uppercase font-black tracking-widest pl-1">Responsável</label>
                  <select 
                    value={formData.co_responsavel}
                    onChange={e => setFormData({...formData, co_responsavel: e.target.value})}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-2xl px-4 py-3 text-sm text-white outline-none focus:border-emerald-500/50 transition-all"
                  >
                    <option value="">Nenhum...</option>
                    {tecnicos.map(t => (
                      <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>{t.pessoa?.no_pessoa}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-6">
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
                  className="flex-1 px-6 py-4 rounded-2xl font-bold uppercase text-[10px] tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                 >
                   {isPending ? 'Salvando...' : 'Confirmar'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

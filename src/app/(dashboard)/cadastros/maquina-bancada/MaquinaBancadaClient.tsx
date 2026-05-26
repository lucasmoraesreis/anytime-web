'use client';

import { useState } from 'react';
import { Plus, Trash2, Cpu, Wrench, CheckCircle, Package } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { createMaquinaBancada, updateMaquinaStatus, deleteMaquinaBancada } from '@/app/actions/maquina-bancada.actions';
import { LoadingButton } from '@/components/ui/LoadingButton';
import { format } from 'date-fns';

export function MaquinaBancadaClient({ initialData, clientes, funcionarios }: any) {
  const [data, setData] = useState(initialData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [equipamento, setEquipamento] = useState('');
  const [problema, setProblema] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [responsavelId, setResponsavelId] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!equipamento) {
      toast({ title: 'Aviso', description: 'Equipamento é obrigatório.' });
      return;
    }

    setIsSubmitting(true);
    const res = await createMaquinaBancada({
      ds_equipamento: equipamento,
      ds_problema: problema || null,
      co_cliente: clienteId ? parseInt(clienteId) : null,
      co_responsavel: responsavelId ? parseInt(responsavelId) : null,
    });

    if (res.success) {
      toast({ title: 'Sucesso', description: 'Máquina registrada.', className: 'bg-emerald-500 text-white' });
      setData([res.data, ...data]);
      setIsModalOpen(false);
      setEquipamento(''); setProblema(''); setClienteId(''); setResponsavelId('');
    } else {
      toast({ title: 'Erro', description: res.message, variant: 'destructive' });
    }
    setIsSubmitting(false);
  };

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    const res = await updateMaquinaStatus(id, newStatus);
    if (res.success) {
      toast({ title: 'Status Atualizado', description: `Status mudou para ${newStatus}` });
      setData(data.map((m: any) => m.co_seq_maquina === id ? { ...m, st_status: newStatus } : m));
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Deseja realmente excluir este registro?')) return;
    const res = await deleteMaquinaBancada(id);
    if (res.success) {
      toast({ title: 'Excluído', description: 'Registro apagado com sucesso.' });
      setData(data.filter((m: any) => m.co_seq_maquina !== id));
    } else {
      toast({ title: 'Erro', description: res.message, variant: 'destructive' });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Aguardando': return <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-bold border border-amber-200">Aguardando</span>;
      case 'Em Análise': return <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold border border-blue-200">Em Análise</span>;
      case 'Consertado': return <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-200">Consertado</span>;
      case 'Entregue': return <span className="bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full text-xs font-bold border border-neutral-200">Entregue</span>;
      default: return <span className="bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full text-xs font-bold">{status}</span>;
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black italic tracking-tighter text-foreground text-3d flex items-center gap-3">
            <Cpu className="text-primary hidden sm:block" size={32} />
            MAQUINÁRIOS DE BANCADA
          </h1>
          <p className="text-sm font-medium text-foreground/60 mt-1 uppercase tracking-widest hidden sm:block">
            ENTRADA, REPAROS INTERNOS E DEVOLUÇÕES
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-2xl font-black tracking-widest uppercase text-xs flex items-center shadow-lg transition-transform hover:-translate-y-0.5"
        >
          <Plus size={16} className="mr-2" /> Nova Entrada
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {data.length === 0 ? (
          <div className="text-center py-12 glass-panel rounded-[2rem]">
            <Package size={48} className="mx-auto text-neutral-300 mb-4" />
            <p className="text-foreground/50 text-sm font-bold uppercase tracking-widest">Nenhuma máquina na bancada</p>
          </div>
        ) : (
          data.map((maquina: any) => (
            <div key={maquina.co_seq_maquina} className="glass-panel p-5 sm:p-6 rounded-3xl sm:rounded-[2rem] border border-border shadow-sm flex flex-col sm:flex-row gap-6 relative group transition-all hover:border-primary/30 hover:shadow-md">
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-4">
                  {getStatusBadge(maquina.st_status)}
                  <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest">Id: {maquina.co_seq_maquina.toString().padStart(4, '0')}</span>
                  <span className="text-xs font-bold text-neutral-400 uppercase tracking-widest bg-neutral-100 rounded-lg px-2">{format(new Date(maquina.dt_entrada), 'dd/MM/yyyy')}</span>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground capitalize-first flex items-center gap-2">
                    {maquina.ds_equipamento}
                  </h3>
                  {maquina.cliente && (
                    <p className="text-sm font-bold text-neutral-500 uppercase tracking-widest mt-1">
                      Cliente: {maquina.cliente.no_razao_social}
                    </p>
                  )}
                  {maquina.ds_problema && (
                    <div className="mt-3 bg-red-50/50 p-4 rounded-2xl border border-red-100">
                      <p className="text-sm font-medium text-red-800">
                        <strong className="text-red-900 uppercase tracking-widest text-[10px] mr-2">Problema Relatado:</strong>
                        {maquina.ds_problema}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:min-w-[200px]">
                <p className="text-[10px] font-black uppercase tracking-widest text-neutral-400 mb-1">Mudar Status</p>
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
                   {['Aguardando', 'Em Análise', 'Consertado', 'Entregue'].map(status => (
                     <button
                       key={status}
                       onClick={() => handleUpdateStatus(maquina.co_seq_maquina, status)}
                       className={`text-xs font-bold w-full p-2 rounded-xl text-left transition-colors border ${maquina.st_status === status ? 'border-primary bg-primary/10 text-primary' : 'bg-transparent border-neutral-200 text-neutral-500 hover:bg-neutral-50'}`}
                     >
                       {status}
                     </button>
                   ))}
                </div>
              </div>
              
              <button onClick={() => handleDelete(maquina.co_seq_maquina)} className="absolute top-4 right-4 text-neutral-300 hover:text-red-500 transition-colors p-2">
                <Trash2 size={18} />
              </button>
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => !isSubmitting && setIsModalOpen(false)}></div>
          <div className="bg-card w-full max-w-lg p-6 rounded-[2rem] shadow-2xl relative z-10 border border-border animate-in fade-in zoom-in-95 duration-200">
            <h2 className="text-xl font-black italic tracking-tighter text-3d mb-6 uppercase">Registrar Entrada de Máquina</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-black uppercase tracking-widest text-neutral-500 ml-2">Equipamento/Modelo *</label>
                <input 
                  autoFocus
                  className="w-full bg-background border-none rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 shadow-inner" 
                  value={equipamento} onChange={e => setEquipamento(e.target.value)}
                  placeholder="Ex: Notebook Dell Inspiron / Motor Weg"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-black uppercase tracking-widest text-neutral-500 ml-2">Problema Apresentado</label>
                <textarea 
                  className="w-full bg-background border-none rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 shadow-inner resize-none h-24" 
                  value={problema} onChange={e => setProblema(e.target.value)}
                  placeholder="Opcional. Ex: Não liga, fonte em curto..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-black uppercase tracking-widest text-neutral-500 ml-2">Cliente (Opcional)</label>
                <select 
                  className="w-full bg-background border-none rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 shadow-inner"
                  value={clienteId} onChange={e => setClienteId(e.target.value)}
                >
                  <option value="">-- Vincular Cliente (Opcional) --</option>
                  {clientes.map((c: any) => (
                    <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>{c.no_razao_social}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-black uppercase tracking-widest text-neutral-500 ml-2">Técnico Responsável</label>
                <select 
                  className="w-full bg-background border-none rounded-2xl p-4 text-sm font-medium focus:ring-2 focus:ring-primary/20 shadow-inner"
                  value={responsavelId} onChange={e => setResponsavelId(e.target.value)}
                >
                  <option value="">-- Vincular Técnico (Opcional) --</option>
                  {funcionarios.map((f: any) => (
                    <option key={f.co_seq_funcionario} value={f.co_seq_funcionario}>{f.pessoa.no_pessoa}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-border">
                <button type="button" onClick={() => setIsModalOpen(false)} disabled={isSubmitting} className="px-5 py-3 text-sm font-bold text-neutral-500 hover:text-neutral-700 transition-colors uppercase tracking-widest rounded-2xl hover:bg-neutral-100">
                  Cancelar
                </button>
                <LoadingButton isLoading={isSubmitting} type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-sm shadow-md transition-transform hover:-translate-y-0.5">
                  Confirmar Entrada
                </LoadingButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

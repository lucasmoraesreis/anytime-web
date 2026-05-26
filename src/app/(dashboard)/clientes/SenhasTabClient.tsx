'use client';

import { useState, useEffect } from 'react';
import { getClienteSenhas, saveClienteSenha, deleteClienteSenha } from '@/app/actions/cliente-extensao.actions';
import { KeyRound, Plus, Trash2, Edit2, Loader2, Link as LinkIcon, Eye, EyeOff, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function SenhasTabClient({ clienteId }: { clienteId: number }) {
  const { toast } = useToast();
  const [senhas, setSenhas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({ id: 0, ds_titulo: '', ds_url: '', ds_usuario: '', ds_senha: '', ds_observacao: '' });
  const [showPassword, setShowPassword] = useState<Record<number, boolean>>({});

  const fetchSenhas = async () => {
    setLoading(true);
    const res = await getClienteSenhas(clienteId);
    if (res.success) setSenhas(res.senhas);
    setLoading(false);
  };

  useEffect(() => {
    fetchSenhas();
  }, [clienteId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ds_titulo || !formData.ds_senha) {
      toast({ title: 'Erro', description: 'Título e Senha são obrigatórios.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const { id: _id, ...rest } = formData;
    const res = await saveClienteSenha({
      id: formData.id || undefined,
      co_cliente: clienteId,
      ...rest
    });
    setSaving(false);
    if (res.success) {
      toast({ title: 'Sucesso', description: 'Credencial salva com sucesso!', className: "bg-emerald-600 text-white border-none" });
      setIsFormOpen(false);
      fetchSenhas();
    } else {
      toast({ title: 'Erro', description: res.error, variant: 'destructive' });
    }
  };

  const handleEdit = (s: any) => {
    setFormData({ id: s.co_seq_senha, ds_titulo: s.ds_titulo, ds_url: s.ds_url || '', ds_usuario: s.ds_usuario || '', ds_senha: s.ds_senha, ds_observacao: s.ds_observacao || '' });
    setIsFormOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir esta credencial?")) return;
    const res = await deleteClienteSenha(id);
    if (res.success) {
      toast({ title: 'Excluído', description: 'Credencial removida.', className: "bg-emerald-600 text-white border-none" });
      fetchSenhas();
    } else {
      toast({ title: 'Erro', description: res.error, variant: 'destructive' });
    }
  };

  const togglePasswordVisibility = (id: number) => {
    setShowPassword(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) return <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-neutral-500" /></div>;

  return (
    <div className="space-y-4">
      {isFormOpen ? (
        <form onSubmit={handleSubmit} className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-4 animate-in fade-in zoom-in-95">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-500" />
            {formData.id ? 'Editar Credencial' : 'Nova Credencial'}
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2">
              <label className="text-xs text-neutral-400">Título / Serviço *</label>
              <input value={formData.ds_titulo} onChange={e => setFormData(p => ({...p, ds_titulo: e.target.value}))} placeholder="Ex: Roteador, Painel Admin, AnyDesk" className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white" />
            </div>
            <div className="space-y-1.5 col-span-2">
              <label className="text-xs text-neutral-400">URL / Endereço (opcional)</label>
              <input value={formData.ds_url} onChange={e => setFormData(p => ({...p, ds_url: e.target.value}))} placeholder="https://..." className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-neutral-400">Usuário (opcional)</label>
              <input value={formData.ds_usuario} onChange={e => setFormData(p => ({...p, ds_usuario: e.target.value}))} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-neutral-400">Senha *</label>
              <input value={formData.ds_senha} onChange={e => setFormData(p => ({...p, ds_senha: e.target.value}))} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white" />
            </div>
            <div className="space-y-1.5 col-span-2">
              <label className="text-xs text-neutral-400">Observações (opcional)</label>
              <textarea value={formData.ds_observacao} onChange={e => setFormData(p => ({...p, ds_observacao: e.target.value}))} rows={2} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white resize-none" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-neutral-800">
            <button type="button" onClick={() => setIsFormOpen(false)} className="px-4 py-2 text-xs bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg">Cancelar</button>
            <button type="submit" disabled={saving} className="px-4 py-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-2">
              {saving ? <Loader2 className="w-3 h-3 animate-spin"/> : <Check className="w-3 h-3"/>} Salvar
            </button>
          </div>
        </form>
      ) : (
        <div className="flex justify-between items-center bg-neutral-900 border border-neutral-800 p-3 rounded-lg">
          <p className="text-sm text-neutral-400">Gerencie chaves, roteadores e acessos remotos.</p>
          <button onClick={() => { setFormData({ id: 0, ds_titulo: '', ds_url: '', ds_usuario: '', ds_senha: '', ds_observacao: '' }); setIsFormOpen(true); }} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors">
            <Plus className="w-3.5 h-3.5" /> Adicionar Credencial
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {senhas.map(s => (
          <div key={s.co_seq_senha} className="bg-neutral-900/50 border border-neutral-800 rounded-xl p-4 flex flex-col hover:border-neutral-700 transition-colors">
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-emerald-500/10 rounded-md">
                  <KeyRound className="w-4 h-4 text-emerald-500" />
                </div>
                <h5 className="font-bold text-sm text-white">{s.ds_titulo}</h5>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => handleEdit(s)} className="p-1.5 text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-md transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
                <button onClick={() => handleDelete(s.co_seq_senha)} className="p-1.5 text-neutral-400 hover:text-red-400 bg-neutral-800 hover:bg-neutral-700 rounded-md transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mt-2 text-sm">
              {s.ds_usuario && (
                <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800">
                  <span className="text-[10px] text-neutral-500 font-bold uppercase block mb-1">Usuário</span>
                  <span className="text-white text-sm">{s.ds_usuario}</span>
                </div>
              )}
              <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800 relative group">
                <span className="text-[10px] text-neutral-500 font-bold uppercase block mb-1">Senha</span>
                <div className="flex justify-between items-center">
                  <span className="text-white font-mono text-sm">{showPassword[s.co_seq_senha] ? s.ds_senha : '••••••••'}</span>
                  <button onClick={() => togglePasswordVisibility(s.co_seq_senha)} className="text-neutral-500 hover:text-white">
                    {showPassword[s.co_seq_senha] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {s.ds_url && (
                <div className="bg-neutral-950 p-2 rounded-lg border border-neutral-800 col-span-2 flex items-center gap-2">
                  <LinkIcon className="w-3.5 h-3.5 text-neutral-500" />
                  <a href={s.ds_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline text-sm truncate">{s.ds_url}</a>
                </div>
              )}
              {s.ds_observacao && (
                <div className="col-span-2 text-xs text-neutral-400 bg-neutral-950 p-2 rounded-lg border border-neutral-800">
                  {s.ds_observacao}
                </div>
              )}
            </div>
          </div>
        ))}
        {senhas.length === 0 && !loading && !isFormOpen && (
          <div className="text-center py-6 text-neutral-500 text-sm bg-neutral-900 border border-neutral-800 rounded-xl">
            Nenhuma credencial ou senha cadastrada.
          </div>
        )}
      </div>
    </div>
  );
}

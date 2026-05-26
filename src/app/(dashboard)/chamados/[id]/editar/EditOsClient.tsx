'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateServiceOrderMetaData } from '@/app/actions/os';
import { toast } from '@/hooks/use-toast';
import { FormEvent } from 'react';
import { ArrowLeft, Save, FileText } from 'lucide-react';
import Link from 'next/link';

export function EditOSClient({ os, empresas, pessoas, tecnicos, tipos }: any) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    co_cliente: os.co_cliente ? String(os.co_cliente) : "",
    co_cliente_pf: os.co_cliente_pf ? String(os.co_cliente_pf) : "",
    co_tecnico_responsavel: os.co_tecnico_responsavel ? String(os.co_tecnico_responsavel) : "",
    co_tipo_servico: os.co_tipo_servico ? String(os.co_tipo_servico) : "",
    ds_problema: os.ds_problema || "",
    ds_sugestao: os.ds_sugestao || "",
    dt_limite_atendimento: os.dt_limite_atendimento ? os.dt_limite_atendimento.split("T")[0] : "",
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload = {
      co_cliente: form.co_cliente ? parseInt(form.co_cliente) : null,
      co_cliente_pf: form.co_cliente_pf ? parseInt(form.co_cliente_pf) : null,
      co_tecnico_responsavel: form.co_tecnico_responsavel ? parseInt(form.co_tecnico_responsavel) : null,
      co_tipo_servico: form.co_tipo_servico ? parseInt(form.co_tipo_servico) : null,
      ds_problema: form.ds_problema,
      ds_sugestao: form.ds_sugestao,
      dt_limite_atendimento: form.dt_limite_atendimento || null,
    };

    const res = await updateServiceOrderMetaData(os.co_seq_ordem_servico, payload);
    if (res.success) {
      toast({ title: 'Sucesso', description: 'Metadados da OS atualizados.', className: 'bg-emerald-500 text-white' });
      router.push(`/chamados/${os.co_seq_ordem_servico}`);
      router.refresh();
    } else {
      toast({ title: 'Erro', description: res.error, variant: 'destructive' });
      setIsSubmitting(false);
    }
  };

  const inputClass = "w-full bg-neutral-900 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all";
  const labelClass = "text-xs font-bold text-neutral-400 uppercase tracking-widest pl-1 mb-1 block";

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans animate-in fade-in duration-500">
      <div className="max-w-4xl mx-auto space-y-6">
        
        <div className="flex items-center gap-4 border-b border-neutral-800 pb-5">
          <Link href={`/chamados/${os.co_seq_ordem_servico}`} className="p-2 hover:bg-neutral-800 rounded-lg transition-colors text-neutral-400 hover:text-white">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white flex items-center gap-2 uppercase">
              <FileText className="w-6 h-6 text-indigo-400" />
              Editar OS #{os.nu_chamado}
            </h1>
            <p className="text-neutral-500 text-sm">Atualização de informações raiz e redirecionamento de OS</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-neutral-950 border border-neutral-800 rounded-[2rem] p-6 shadow-xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelClass}>Cliente PJ</label>
              <select value={form.co_cliente} onChange={e => setForm({...form, co_cliente: e.target.value, co_cliente_pf: ""})} className={inputClass}>
                <option value="">-- Selecione PJ --</option>
                {empresas.map((e: any) => <option key={e.co_seq_pessoa_juridica} value={e.co_seq_pessoa_juridica}>{e.no_razao_social}</option>)}
              </select>
            </div>
            
            <div>
              <label className={labelClass}>Cliente PF</label>
              <select value={form.co_cliente_pf} onChange={e => setForm({...form, co_cliente_pf: e.target.value, co_cliente: ""})} className={inputClass} disabled={!!form.co_cliente}>
                <option value="">-- Selecione PF --</option>
                {pessoas.map((p: any) => <option key={p.co_seq_pessoa_fisica} value={p.co_seq_pessoa_fisica}>{p.pessoa.no_pessoa}</option>)}
              </select>
            </div>

            <div>
              <label className={labelClass}>Técnico Responsável</label>
              <select value={form.co_tecnico_responsavel} onChange={e => setForm({...form, co_tecnico_responsavel: e.target.value})} className={inputClass} required>
                <option value="">-- Atribuir Técnico --</option>
                {tecnicos.map((t: any) => <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>{t.pessoa.no_pessoa}</option>)}
              </select>
            </div>

            <div>
              <label className={labelClass}>Tipo de Serviço</label>
              <select value={form.co_tipo_servico} onChange={e => setForm({...form, co_tipo_servico: e.target.value})} className={inputClass} required>
                <option value="">-- Selecione --</option>
                {tipos.map((ts: any) => <option key={ts.co_seq_tipo_servico} value={ts.co_seq_tipo_servico}>{ts.ds_tipo_servico}</option>)}
              </select>
            </div>
            
            <div className="md:col-span-2">
              <label className={labelClass}>Data Limite (SLA)</label>
              <input type="date" value={form.dt_limite_atendimento} onChange={e => setForm({...form, dt_limite_atendimento: e.target.value})} className={`${inputClass} [color-scheme:dark]`} />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Relato do Problema</label>
              <textarea value={form.ds_problema} onChange={e => setForm({...form, ds_problema: e.target.value})} rows={4} className={`${inputClass} resize-none`} required />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Sugestão / Notas Internas</label>
              <textarea value={form.ds_sugestao} onChange={e => setForm({...form, ds_sugestao: e.target.value})} rows={3} className={`${inputClass} resize-none`} />
            </div>
          </div>

          <div className="pt-6 border-t border-neutral-800 flex justify-end gap-4">
            <Link href={`/chamados/${os.co_seq_ordem_servico}`} className="px-6 py-3 text-sm font-bold text-neutral-400 hover:text-white transition-colors rounded-xl border border-neutral-800 hover:bg-neutral-800">
              Cancelar
            </Link>
            <button type="submit" disabled={isSubmitting} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-bold transition-all disabled:opacity-50">
              <Save className="w-5 h-5" />
              {isSubmitting ? "Salvando..." : "Salvar Alterações"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

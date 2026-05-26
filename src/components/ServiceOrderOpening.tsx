"use client";

import { useState } from "react";
import { 
  Save, FileText, Clock, User, Activity, Calendar, MessageSquare, Building2, Wrench
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

export function ServiceOrderOpening({ initialData }: { initialData?: any }) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<'intervencoes' | 'comentarios' | 'agenda'>('intervencoes');
  
  const osData = initialData;
  const isResolvido = osData?.st_resolvido === 'S';

  const handleSaveOS = async () => {
    toast({ 
      title: "Arquitetura SQL", 
      description: "Operação bloqueada: Base em modo de rastro histórico (ReadOnly).",
      variant: "destructive"
    });
  };

  return (
    <div className="p-10 space-y-10 animate-in slide-in-from-bottom-8 duration-1000 relative">
      <div className="glass-panel rounded-[48px] overflow-hidden border-primary/10 shadow-2xl">
        <div className="bg-white/[0.03] border-b border-white/5 p-10 flex items-center justify-between">
          <div className="flex flex-col">
            <h2 className="text-4xl font-black text-white tracking-tighter uppercase text-3d flex items-center gap-4">
              <span>CONTROLE</span>
              <span className="text-primary">O.S. LEGADA</span>
              <span className="text-[14px] bg-primary/10 text-primary border border-primary/20 px-4 py-1 rounded-xl font-mono">
                {osData?.nu_chamado ? `#${osData.nu_chamado}` : 'NOVO PROTOCOLO'}
              </span>
            </h2>
            <div className="flex items-center gap-3 mt-4">
              <Building2 size={14} className="text-primary" />
              <p className="text-[11px] font-black text-white uppercase tracking-widest">
                Cliente: {osData?.cliente?.no_razao_social ?? "CLIENTE LEGADO (TB_PESSOA_JURIDICA)"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-4 bg-white/5 px-6 py-4 rounded-2xl border border-white/5 shadow-inner">
              <Switch 
                checked={isResolvido} 
                disabled
                className="data-[state=checked]:bg-emerald-500" 
              />
              <span className="text-[11px] font-black text-white uppercase tracking-widest">RESOLVIDA? (st_resolvido)</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-8 p-10 space-y-12 border-r border-white/5">
            <div className="space-y-8">
              <h3 className="text-[12px] font-black text-primary uppercase tracking-[0.4em] flex items-center gap-3 border-b border-white/5 pb-4">
                <FileText size={16} /> Relato Técnico (ds_problema)
              </h3>
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Problema Reportado</label>
                  <textarea 
                    className="modern-input w-full h-48 py-6 resize-none bg-[#020406]/60 text-white font-bold text-sm tracking-tight leading-relaxed" 
                    defaultValue={osData?.ds_problema || ''}
                    readOnly
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Sugestão de Solução (ds_sugestao)</label>
                  <textarea 
                    className="modern-input w-full h-32 py-6 resize-none bg-[#020406]/60 text-white font-bold text-sm" 
                    defaultValue={osData?.ds_sugestao || ''}
                    readOnly
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 p-10 bg-white/[0.01] space-y-12">
            <div className="space-y-8">
              <h3 className="text-[12px] font-black text-primary uppercase tracking-[0.4em] border-b border-white/5 pb-4 mb-6 flex items-center gap-3">
                <Activity size={16} /> Parâmetros SQL
              </h3>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-2">Técnico Resp. (co_tecnico)</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary w-4 h-4" />
                    <input 
                      type="text" 
                      className="modern-input w-full !pl-12 opacity-80 uppercase text-[11px]" 
                      defaultValue={osData?.tecnico?.pessoa?.no_pessoa ?? 'NÃO ATRIBUÍDO'} 
                      readOnly 
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-2">Data Limite (dt_limite)</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 text-primary w-4 h-4" />
                    <input 
                      type="text" 
                      className="modern-input w-full !pl-12 font-mono"
                      defaultValue={osData?.dt_limite_atendimento ? new Date(osData.dt_limite_atendimento).toLocaleDateString('pt-BR') : '---'}
                      readOnly
                    />
                  </div>
                </div>

                <div className="p-6 bg-primary/5 rounded-3xl border border-primary/10">
                  <p className="text-[10px] text-primary font-black uppercase tracking-widest">Protocolo SQL (nu_chamado)</p>
                  <p className="text-2xl font-black text-white tracking-tighter mt-1">{osData?.nu_chamado || '---'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 bg-[#020406]/30">
          <div className="flex bg-white/[0.02]">
            {[
              { id: 'intervencoes', label: 'Histórico (tb_intervencao)', icon: Wrench },
              { id: 'agenda', label: 'Agenda (tb_agenda)', icon: Clock },
              { id: 'comentarios', label: 'Mural (tb_comentario)', icon: MessageSquare }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex-1 py-8 flex items-center justify-center gap-3 text-[11px] font-black uppercase tracking-[0.3em] transition-all border-r border-white/5 last:border-0",
                  activeTab === tab.id 
                    ? "bg-primary text-[#020406] shadow-lg shadow-primary/20" 
                    : "text-slate-500 hover:bg-white/5"
                )}
              >
                <tab.icon size={16} /> {tab.label}
              </button>
            ))}
          </div>

          <div className="p-10 min-h-[400px]">
            {activeTab === 'intervencoes' && (
              <div className="space-y-10 animate-in fade-in duration-500">
                <h4 className="text-2xl font-black text-white text-3d uppercase tracking-tight flex items-center gap-3">
                  <div className="w-2 h-8 bg-primary rounded-full" /> Intervenções Técnicas
                </h4>
                <div className="glass-panel rounded-[32px] overflow-hidden border-white/5 shadow-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white/5 border-b border-white/10">
                        <th className="px-8 py-5 text-[10px] font-black text-primary uppercase tracking-widest">Técnico</th>
                        <th className="px-8 py-5 text-[10px] font-black text-primary uppercase tracking-widest">Data (dt_interv)</th>
                        <th className="px-8 py-5 text-[10px] font-black text-primary uppercase tracking-widest">KM (nu_desloc)</th>
                        <th className="px-8 py-5 text-[10px] font-black text-primary uppercase tracking-widest">Observação (ds_observacao)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {osData?.intervencoes?.length > 0 ? (
                        osData.intervencoes.map((i: any) => (
                          <tr key={i.co_seq_intervencao} className="hover:bg-white/[0.03] transition-colors">
                            <td className="px-8 py-6">
                              <p className="text-white text-[12px] font-black uppercase">{i.funcionario?.pessoa?.no_pessoa ?? 'DESCONHECIDO'}</p>
                            </td>
                            <td className="px-8 py-6">
                              <p className="text-white text-[12px] font-black font-mono">
                                {i.dt_intervencao ? new Date(i.dt_intervencao).toLocaleDateString('pt-BR') : '---'}
                              </p>
                              <p className="text-primary text-[10px] font-bold">{i.hr_inicio ?? '--:--'} {'->'} {i.hr_fim ?? '--:--'}</p>
                            </td>
                            <td className="px-8 py-6">
                              <span className="bg-primary/10 text-primary text-[11px] font-black px-3 py-1 rounded-lg border border-primary/20">
                                {i.nu_deslocamento ?? 0} KM
                              </span>
                            </td>
                            <td className="px-8 py-6 text-slate-300 text-[12px] font-medium uppercase truncate max-w-lg italic">
                              "{i.ds_observacao ?? 'SEM RELATO'}"
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr><td colSpan={4} className="py-24 text-center text-slate-600 font-black uppercase text-[11px] tracking-widest">Sem registros históricos em tb_intervencao</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-10 border-t border-white/10 flex justify-end gap-6 bg-[#020406]/60 backdrop-blur-xl">
          <button onClick={handleSaveOS} className="modern-btn-primary h-16 px-20">
            <Save size={24} />
            <span>EXPORTAR PARA PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, Suspense } from 'react';
import { ModernHeader } from "@/components/ModernHeader";
import { ModernSidebar } from "@/components/ModernSidebar";
import { ClientManagement } from "@/components/ClientManagement";
import { EmployeeManagement } from "@/components/EmployeeManagement";
import { ServiceOrderManagement } from "@/components/ServiceOrderManagement";
import { ServiceOrderOpening } from "@/components/ServiceOrderOpening";
import { MyData } from "@/components/MyData";
import { Reports } from "@/components/Reports";
import { MigrationTool } from "@/components/MigrationTool";
import { LookupMaintenance } from "@/components/LookupMaintenance";
import { DisplacementReport } from "@/components/DisplacementReport";
import { useSearchParams } from 'next/navigation';
import { Activity, Clock, Database, RefreshCcw } from 'lucide-react';
import { getDashboardStats } from '@/app/actions/dashboard';

function DashboardContent() {
  const searchParams = useSearchParams();
  const activePage = searchParams.get('page') || 'home';
  const selectedId = searchParams.get('id');

  const [stats, setStats] = useState({ abertas: 0, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardStats().then(data => {
      setStats(data);
      setLoading(false);
    });
  }, []);

  const renderActivePage = () => {
    switch (activePage) {
      case 'home':
        return (
          <div className="p-6 md:p-10 space-y-8 md:space-y-12 animate-in fade-in duration-1000">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl md:text-5xl font-black text-foreground tracking-tighter text-3d uppercase italic">Painel <span className="text-primary">Operacional</span>.</h2>
                <p className="text-[9px] md:text-[11px] font-black text-slate-500 uppercase tracking-[0.5em] mt-2">
                  MODO LOCAL ATIVADO - DATA BINDING SQL 1:1
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              <div className="glass-card p-8 md:p-10 group border-primary/10">
                <div className="flex items-start justify-between">
                  <div className="space-y-4">
                    <p className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.4em] text-slate-500">OS em aberto</p>
                    <span className="text-5xl md:text-6xl font-black text-foreground text-3d">
                      {loading ? '...' : stats.abertas}
                    </span>
                    <p className="text-[9px] md:text-[10px] font-black text-primary uppercase tracking-widest mt-2">BANCO LOCAL SQLITE</p>
                  </div>
                  <div className="p-3 md:p-4 bg-primary/10 rounded-2xl border border-primary/20"><Activity size={24} className="text-primary" /></div>
                </div>
              </div>

              <div className="glass-card p-8 md:p-10 group border-blue-500/10">
                <div className="flex items-start justify-between">
                  <div className="space-y-4">
                    <p className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.4em] text-slate-500">total histórico</p>
                    <span className="text-5xl md:text-6xl font-black text-foreground text-3d">
                      {loading ? '...' : stats.total}
                    </span>
                    <p className="text-[9px] md:text-[10px] font-black text-blue-500 uppercase tracking-widest mt-2">REGISTROS TOTAIS</p>
                  </div>
                  <div className="p-3 md:p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20"><Clock size={24} className="text-blue-500" /></div>
                </div>
              </div>
            </div>

            <div className="glass-panel p-6 md:p-10 rounded-[32px] md:rounded-[48px]">
              <h3 className="text-lg md:text-xl font-black text-foreground text-3d uppercase tracking-widest mb-6 md:mb-8">Acesso Direto</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:gap-6">
                {[
                  { id: 'os_abertura', label: 'Abrir O.S.', icon: Activity },
                  { id: 'clientes', label: 'Bases Clientes', icon: RefreshCcw },
                  { id: 'os', label: 'Painel Global', icon: Activity },
                  { id: 'relatorios', label: 'Estatísticas', icon: Clock }
                ].map((item) => (
                  <a key={item.id} href={`?page=${item.id}`} className="glass-card p-6 md:p-8 flex flex-col items-center gap-4 hover:border-primary/50 transition-all">
                    <div className="p-3 md:p-4 bg-primary/10 rounded-2xl"><item.icon size={18} className="text-primary" /></div>
                    <span className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-400">{item.label}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        );
      case 'meus_dados': return <MyData />;
      case 'clientes': return <ClientManagement />;
      case 'funcionarios': return <EmployeeManagement />;
      case 'os': return <ServiceOrderManagement mode="open" />;
      case 'os_fechadas': return <ServiceOrderManagement mode="closed" />;
      case 'os_abertura': return <ServiceOrderOpening />;
      case 'migration': return <MigrationTool />;
      case 'relatorios': return <Reports initialMode="completo" />;
      case 'relatorios-desempenho': return <Reports initialMode="desempenho" />;
      case 'relatorios-problemas': return <Reports initialMode="problemas" />;
      case 'relatorios-km': return <Reports initialMode="km" />;
      case 'manutencao_telefone': return <LookupMaintenance lookupType="tipo_telefone" title="Tipo de Telefone" />;
      case 'manutencao_funcionario': return <LookupMaintenance lookupType="tipo_funcionario" title="Tipo de Funcionário" />;
      case 'manutencao_servico': return <LookupMaintenance lookupType="tipo_servico" title="Tipo de Serviço" />;
      case 'manutencao_veiculo': return <LookupMaintenance lookupType="veiculo" title="Veículos" />;
      case 'manutencao_combustivel': return <LookupMaintenance lookupType="gasolina" title="Combustível" />;
      case 'perfil': return <LookupMaintenance lookupType="perfil" title="Perfis" />;
      case 'problema': return <LookupMaintenance lookupType="categoria_problema" title="Categorias de Problema" />;
      case 'deslocamentos': return <Reports initialMode="km" />;
      default: return <div className="p-10 text-center font-black uppercase text-slate-500">Módulo Não Encontrado</div>;
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background">
      <ModernSidebar activePage={activePage} />
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <ModernHeader />
        <main className="flex-1 overflow-y-auto custom-scrollbar">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen bg-background"><Database className="animate-pulse text-primary" size={48} /></div>}>
      <DashboardContent />
    </Suspense>
  );
}

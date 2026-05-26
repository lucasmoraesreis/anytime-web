import { getOrdensDeServico, getFuncionarios } from "@/app/actions/system.actions";
import Link from "next/link";
import { ChamadosTableClient } from "./ChamadosTableClient";
import { QuickColorPicker } from "@/components/QuickColorPicker";
import { getSession } from "@/lib/session";
import { DashboardFilters } from "./DashboardFilters";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const session = await getSession();
  const currentTheme = session?.userParams?.tema || 'dark';
  const currentColor = session?.userParams?.cor || 'indigo';

  const params = await searchParams;
  const status = params?.status as "N" | "S" | "E" | "all" | undefined;
  const dataInicio = params?.dataInicio;
  const dataFim = params?.dataFim;
  const page = params?.page ? parseInt(params.page) : 1;

  // Se usuário for admin, filterByMe = false (vê todos os chamados). 
  // Caso contrário, filterByMe = true (vê só as dele).
  const result = await getOrdensDeServico(!session?.userParams?.isAdmin, {
    status,
    dataInicio,
    dataFim,
    page,
    pageSize: 25,
    semIntervencao: true,
  });
  
  const ordens = result.success ? (result as any).data : [];
  if (!result.success) {
    console.error("DASHBOARD ERROR:", (result as any).error);
  }

  const fRes = await getFuncionarios();
  const tecnicos = fRes.success ? (fRes as any).data : [];

  return (
    <div className="min-h-screen bg-background text-foreground p-8 font-sans transition-colors duration-500">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tight text-foreground mb-2" style={{ fontFamily: "'Inter', sans-serif" }}>
              Painel de Chamados
            </h1>
            <p className="text-muted-foreground">
              Acompanhamento de O.S. (Sem Intervenção) - {session?.userParams?.isAdmin ? "Visão Geral (Todos os Técnicos)" : "Meus Chamados"}
            </p>
          </div>
          <div className="flex flex-wrap md:flex-nowrap items-center gap-4">
            <QuickColorPicker initialTheme={currentTheme} initialColor={currentColor} />
            <Link 
              href="/clientes" 
              className="px-6 py-3 bg-foreground/[0.07] hover:bg-foreground/[0.12] text-sm font-semibold rounded-xl text-foreground transition-colors shadow-sm border border-border"
            >
              Gerenciar Clientes
            </Link>
            <Link href="/chamados/abrir" className="px-6 py-3 bg-pink-600 hover:bg-pink-700 text-sm font-semibold rounded-xl text-white transition-colors shadow-lg shadow-pink-600/20">
              + Nova OS
            </Link>
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
             { label: "Pendentes", count: ordens?.filter((o: any) => o.st_resolvido === "N").length || 0, color: "text-amber-500" },
             { label: "Em Espera", count: ordens?.filter((o: any) => o.st_resolvido === "E").length || 0, color: "text-blue-500" },
             { label: "Total sem Intervenção", count: ordens?.length || 0, color: "text-foreground" }
          ].map((stat, i) => (
            <div key={i} className="p-6 rounded-2xl bg-card border border-border backdrop-blur-sm shadow-xl">
              <p className="text-muted-foreground text-sm font-medium mb-1">{stat.label}</p>
              <p className={`text-4xl font-black ${stat.color}`}>{stat.count}</p>
            </div>
          ))}
        </div>

        {/* OS List */}
        <div className="bg-card/60 rounded-3xl border border-border overflow-hidden backdrop-blur-md shadow-2xl">
          <div className="p-6 border-b border-border bg-card">
            <h2 className="text-xl font-bold text-foreground tracking-tight mb-4">O.S. Pendentes (Sem Intervenção)</h2>
            <DashboardFilters />
          </div>
          
          <div className="overflow-x-auto">
            <ChamadosTableClient ordens={ordens as any} tecnicos={tecnicos as any} />
          </div>
          
          {/* Pagination simple para visualização */}
          {(result as any).totalPages > 1 && (
            <div className="p-4 border-t border-border bg-card/50 flex justify-center gap-2">
              <Link 
                href={`?${new URLSearchParams({...params, page: String(Math.max(1, page - 1))}).toString()}`}
                className={`px-4 py-2 border border-border rounded-lg text-sm font-medium transition-colors ${page === 1 ? 'opacity-50 pointer-events-none' : 'hover:bg-foreground/[0.05]'}`}
              >
                Anterior
              </Link>
              <div className="px-4 py-2 text-sm font-medium text-muted-foreground flex items-center">
                Página {page} de {(result as any).totalPages} ({(result as any).totalCount} registros)
              </div>
              <Link 
                href={`?${new URLSearchParams({...params, page: String(Math.min((result as any).totalPages, page + 1))}).toString()}`}
                className={`px-4 py-2 border border-border rounded-lg text-sm font-medium transition-colors ${page === (result as any).totalPages ? 'opacity-50 pointer-events-none' : 'hover:bg-foreground/[0.05]'}`}
              >
                Próxima
              </Link>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

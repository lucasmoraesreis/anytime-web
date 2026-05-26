import { getOrdensDeServico } from "@/app/actions/system.actions";
import Link from "next/link";

export default async function RelatorioGerencialPage() {
  const result = await getOrdensDeServico(false);
  const ordens = result.success ? result.data || [] : [];

  const total = ordens.length;
  const abertas = ordens.filter((o: any) => o.st_resolvido === "N").length;
  const emAnalise = ordens.filter((o: any) => o.st_resolvido === "E").length;
  const resolvidas = ordens.filter((o: any) => o.st_resolvido === "S").length;
  const txResolucao = total > 0 ? Math.round((resolvidas / total) * 100) : 0;

  // By technician
  const byTech = ordens.reduce((acc: Record<string, { nome: string; total: number; resolvidos: number }>, os: any) => {
    const nome = os.tecnico?.pessoa?.no_pessoa || "Não atribuído";
    if (!acc[nome]) acc[nome] = { nome, total: 0, resolvidos: 0 };
    acc[nome].total++;
    if (os.st_resolvido === "S") acc[nome].resolvidos++;
    return acc;
  }, {});

  // By client
  const byClient = ordens.reduce((acc: Record<string, { nome: string; total: number }>, os: any) => {
    const nome = os.cliente?.no_fantasia || os.cliente?.no_razao_social || "Sem cliente";
    if (!acc[nome]) acc[nome] = { nome, total: 0 };
    acc[nome].total++;
    return acc;
  }, {});

  const topTechs = Object.values(byTech).sort((a: any, b: any) => b.total - a.total).slice(0, 5);
  const topClients = Object.values(byClient).sort((a: any, b: any) => b.total - a.total).slice(0, 5);

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center gap-3 border-b border-neutral-800 pb-5">
          <Link href="/relatorios" className="text-neutral-500 hover:text-white text-sm">&larr; Relatórios</Link>
          <h1 className="text-2xl font-bold text-white">Relatório Gerencial</h1>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total de O.S.", val: total, color: "text-white", border: "border-neutral-700" },
            { label: "Em Aberto", val: abertas, color: "text-amber-400", border: "border-amber-500/20" },
            { label: "Em Análise", val: emAnalise, color: "text-blue-400", border: "border-blue-500/20" },
            { label: "Taxa Resolução", val: `${txResolucao}%`, color: "text-emerald-400", border: "border-emerald-500/20" },
          ].map(s => (
            <div key={s.label} className={`bg-neutral-900 border ${s.border} rounded-xl p-5`}>
              <p className="text-neutral-500 text-xs uppercase font-semibold mb-1">{s.label}</p>
              <p className={`text-4xl font-black ${s.color}`}>{s.val}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* By Technician */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
            <h3 className="text-sm font-bold text-neutral-300 uppercase tracking-wider mb-4">Performance por Técnico</h3>
            <div className="space-y-3">
              {topTechs.map((t: any) => {
                const pct = t.total > 0 ? Math.round((t.resolvidos / t.total) * 100) : 0;
                return (
                  <div key={t.nome}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-neutral-300 font-medium">{t.nome}</span>
                      <span className="text-neutral-500">{t.resolvidos}/{t.total} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {topTechs.length === 0 && <p className="text-neutral-600 text-xs">Sem dados.</p>}
            </div>
          </div>

          {/* By Client */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
            <h3 className="text-sm font-bold text-neutral-300 uppercase tracking-wider mb-4">Clientes com Mais O.S.</h3>
            <div className="space-y-3">
              {topClients.map((c: any) => {
                const pct = total > 0 ? Math.round((c.total / total) * 100) : 0;
                return (
                  <div key={c.nome}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-neutral-300 font-medium">{c.nome}</span>
                      <span className="text-neutral-500">{c.total} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {topClients.length === 0 && <p className="text-neutral-600 text-xs">Sem dados.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

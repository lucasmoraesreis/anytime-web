import { getOrdensDeServico } from "@/app/actions/system.actions";
import Link from "next/link";

export default async function AgendaPage() {
  const result = await getOrdensDeServico(false);
  const ordens = result.success ? (result as any).data || [] : [];

  // Group OS by date
  const byDate = ordens.reduce((acc: Record<string, any[]>, os: any) => {
    if (!os.dt_inicio) return acc;
    const date = new Date(os.dt_inicio).toLocaleDateString("pt-BR");
    if (!acc[date]) acc[date] = [];
    acc[date].push(os);
    return acc;
  }, {});

  const dates = Object.keys(byDate).sort((a, b) => {
    const [da, ma, ya] = a.split("/").map(Number);
    const [db, mb, yb] = b.split("/").map(Number);
    return new Date(yb, mb - 1, db).getTime() - new Date(ya, ma - 1, da).getTime();
  });

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3 border-b border-neutral-800 pb-5">
          <Link href="/relatorios" className="text-neutral-500 hover:text-white text-sm">&larr; Relatórios</Link>
          <h1 className="text-2xl font-bold text-white">Agenda de Atendimentos</h1>
        </div>

        <div className="space-y-6">
          {dates.map(date => (
            <div key={date}>
              <div className="flex items-center gap-3 mb-3">
                <div className="h-px flex-1 bg-neutral-800" />
                <span className="text-xs font-bold text-neutral-400 bg-neutral-900 px-3 py-1 rounded-full border border-neutral-700">{date}</span>
                <div className="h-px flex-1 bg-neutral-800" />
              </div>
              <div className="space-y-2">
                {byDate[date].map((os: any) => (
                  <Link key={os.co_seq_ordem_servico} href={`/chamados/${os.co_seq_ordem_servico}`}
                    className="flex items-center gap-4 p-3 bg-neutral-900 border border-neutral-800 rounded-lg hover:border-indigo-500/30 transition-colors">
                    <div className={`w-2 h-10 rounded-full flex-shrink-0 ${
                      os.st_resolvido === "S" ? "bg-emerald-500" : os.st_resolvido === "N" ? "bg-amber-500" : "bg-blue-500"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-indigo-400 text-xs">#{os.nu_chamado}</span>
                        <span className="text-neutral-300 font-semibold text-sm truncate">{os.cliente?.no_fantasia || os.cliente?.no_razao_social || "—"}</span>
                      </div>
                      <p className="text-neutral-500 text-xs truncate mt-0.5">{os.ds_problema || "—"}</p>
                    </div>
                    <span className="text-xs text-neutral-500 flex-shrink-0">{os.tecnico?.pessoa?.no_pessoa || "—"}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
          {dates.length === 0 && <div className="py-16 text-center text-neutral-500">Nenhum atendimento registrado.</div>}
        </div>
      </div>
    </div>
  );
}

import { getOrdensDeServico } from "@/app/actions/system.actions";
import Link from "next/link";

export default async function RelatorioBasicoPage() {
  const result = await getOrdensDeServico(false);
  const ordens = result.success ? (result as any).data || [] : [];

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3 border-b border-neutral-800 pb-5">
          <Link href="/relatorios" className="text-neutral-500 hover:text-white text-sm">&larr; Relatórios</Link>
          <h1 className="text-2xl font-bold text-white">Relatório Básico de O.S.</h1>
          <span className="text-xs bg-neutral-800 text-neutral-400 px-2 py-0.5 rounded font-mono">{ordens.length} registros</span>
        </div>

        <div className="rounded-xl border border-neutral-800 overflow-hidden bg-neutral-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-800 text-neutral-400 text-xs uppercase">
                  <th className="px-4 py-3 text-left">Nº O.S.</th>
                  <th className="px-4 py-3 text-left">Cliente</th>
                  <th className="px-4 py-3 text-left">Técnico</th>
                  <th className="px-4 py-3 text-left">Tipo</th>
                  <th className="px-4 py-3 text-left">Abertura</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                {ordens.map((os: any) => (
                  <tr key={os.co_seq_ordem_servico} className="hover:bg-neutral-800/30 transition-colors">
                    <td className="px-4 py-2.5">
                      <Link href={`/chamados/${os.co_seq_ordem_servico}`} className="font-mono text-indigo-400 hover:underline">#{os.nu_chamado}</Link>
                    </td>
                    <td className="px-4 py-2.5 text-neutral-300">{os.cliente?.no_fantasia || os.cliente?.no_razao_social || "—"}</td>
                    <td className="px-4 py-2.5 text-neutral-400 text-xs">{os.tecnico?.pessoa?.no_pessoa || "—"}</td>
                    <td className="px-4 py-2.5 text-neutral-500 text-xs">{os.tipo?.ds_tipo_servico || "—"}</td>
                    <td className="px-4 py-2.5 text-neutral-400 text-xs font-mono">
                      {os.dt_inicio ? new Date(os.dt_inicio).toLocaleDateString("pt-BR") : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded border font-bold ${
                        os.st_resolvido === "S" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                        os.st_resolvido === "N" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                      }`}>
                        {os.st_resolvido === "S" ? "Resolvido" : os.st_resolvido === "N" ? "Aberto" : "Em Análise"}
                      </span>
                    </td>
                  </tr>
                ))}
                {ordens.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-neutral-500">Nenhuma O.S. registrada.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

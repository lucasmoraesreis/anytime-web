import { getOrdensDeServico } from "@/app/actions/system.actions";
import Link from "next/link";

export default async function RelatorioCompletoPage() {
  const result = await getOrdensDeServico(false);
  const ordens = result.success ? (result as any).data || [] : [];

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3 border-b border-neutral-800 pb-5">
          <Link href="/relatorios" className="text-neutral-500 hover:text-white text-sm">&larr; Relatórios</Link>
          <h1 className="text-2xl font-bold text-white">Relatório Completo de O.S.</h1>
          <span className="text-xs bg-neutral-800 text-neutral-400 px-2 py-0.5 rounded font-mono">{ordens.length} registros</span>
        </div>

        <div className="space-y-4">
          {ordens.map((os: any) => (
            <div key={os.co_seq_ordem_servico} className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Link href={`/chamados/${os.co_seq_ordem_servico}`} className="font-mono text-lg font-black text-indigo-400 hover:underline">
                    #{os.nu_chamado}
                  </Link>
                  <span className={`text-xs px-2 py-0.5 rounded border font-bold ${
                    os.st_resolvido === "S" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    os.st_resolvido === "N" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                  }`}>
                    {os.st_resolvido === "S" ? "Resolvido" : os.st_resolvido === "N" ? "Aberto" : "Em Análise"}
                  </span>
                  <span className="text-xs text-neutral-500 bg-neutral-800 px-2 py-0.5 rounded">{os.tipo?.ds_tipo_servico || "Suporte"}</span>
                </div>
                <div className="text-xs text-neutral-500 font-mono text-right">
                  <div>Abertura: {os.dt_inicio ? new Date(os.dt_inicio).toLocaleString("pt-BR") : "—"}</div>
                  {os.dt_fechamento && <div className="text-emerald-400">Encerrado: {new Date(os.dt_fechamento).toLocaleString("pt-BR")}</div>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-neutral-500 text-xs uppercase mb-1">Cliente</p>
                  <p className="text-neutral-200 font-semibold">{os.cliente?.no_fantasia || os.cliente?.no_razao_social || "—"}</p>
                  <p className="text-neutral-500 text-xs font-mono">{os.cliente?.nu_cnpj || ""}</p>
                </div>
                <div>
                  <p className="text-neutral-500 text-xs uppercase mb-1">Técnico Responsável</p>
                  <p className="text-indigo-400 font-semibold">{os.tecnico?.pessoa?.no_pessoa || "Não atribuído"}</p>
                </div>
              </div>

              <div>
                <p className="text-neutral-500 text-xs uppercase mb-1">Problema Relatado</p>
                <p className="text-neutral-300 bg-neutral-950 p-3 rounded-lg border border-neutral-800 text-sm leading-relaxed">{os.ds_problema || "—"}</p>
              </div>

              {os.ds_sugestao && (
                <div>
                  <p className="text-neutral-500 text-xs uppercase mb-1">Observação / Solução</p>
                  <p className="text-neutral-400 text-sm italic">{os.ds_sugestao}</p>
                </div>
              )}

              {os.intervencoes && os.intervencoes.length > 0 && (
                <div>
                  <p className="text-neutral-500 text-xs uppercase mb-2">Intervenções ({os.intervencoes.length})</p>
                  <div className="space-y-2">
                    {os.intervencoes.map((i: any) => (
                      <div key={i.co_seq_intervencao} className="bg-neutral-800/50 rounded-lg p-3 text-xs flex items-start gap-3">
                        <div>
                          <p className="font-semibold text-neutral-300">{i.funcionario?.pessoa?.no_pessoa || "Técnico"}</p>
                          <p className="text-neutral-500">{new Date(i.dt_intervencao).toLocaleDateString("pt-BR")} — {i.hr_inicio || "?"}→{i.hr_fim || "?"}</p>
                          {i.ds_observacao && <p className="text-neutral-400 mt-1">{i.ds_observacao}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {os.comentarios && os.comentarios.length > 0 && (
                <div>
                  <p className="text-neutral-500 text-xs uppercase mb-2">Comentários ({os.comentarios.length})</p>
                  <div className="space-y-1">
                    {os.comentarios.map((c: any) => (
                      <div key={c.co_seq_comentario} className="text-xs flex gap-2">
                        <span className="text-neutral-600 font-mono">{new Date(c.dt_comentario).toLocaleString("pt-BR")}</span>
                        <span className="text-neutral-400">{c.ds_comentario}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {ordens.length === 0 && (
            <div className="py-16 text-center text-neutral-500">Nenhuma O.S. registrada no banco de dados.</div>
          )}
        </div>
      </div>
    </div>
  );
}

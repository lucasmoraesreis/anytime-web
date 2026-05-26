import { getServiceOrderById, updateServiceOrderStatus, addComment } from "@/app/actions/os";
import { getOsStatusStyle } from "@/lib/os-status";
import { getSession } from "@/lib/session";
import { serializePrisma } from "@/lib/serialize";
import prisma from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterIntervencao } from "./RegisterIntervencao";
import { MediaManager } from "./MediaManager";

export default async function ChamadoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const os = await getServiceOrderById(parseInt(id));

  if (!os) {
    return (
      <div className="min-h-screen bg-[#09090b] text-neutral-100 flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-6xl font-black text-neutral-700">404</p>
          <p className="text-neutral-500 uppercase text-xs tracking-widest font-bold">Ordem de Serviço não encontrada</p>
          <Link href="/" className="text-primary underline text-sm">Voltar ao Painel</Link>
        </div>
      </div>
    );
  }

  // Fetch session for current tech ID
  const session = await getSession();
  const currentTechId = session?.userParams?.techId ?? null;

  // Fetch lookup data for the intervention form
  const [rawTecnicos, rawVeiculos] = await Promise.all([
    prisma.tb_funcionario.findMany({
      where: { st_ativo: "S" },
      include: { pessoa: true },
      orderBy: { co_seq_funcionario: "asc" },
    }),
    prisma.tb_veiculo.findMany({
      orderBy: { ds_modelo: "asc" },
    }),
  ]);

  const tecnicos = serializePrisma(rawTecnicos);
  const veiculos = serializePrisma(rawVeiculos);

  const style = getOsStatusStyle(os.st_resolvido);

  async function handleGerenciarChamado(formData: FormData) {
    "use server";
    const newStatus = formData.get("status") as string;
    const coTecnico = formData.get("co_tecnico") ? parseInt(formData.get("co_tecnico") as string) : undefined;
    await updateServiceOrderStatus(parseInt(id), newStatus, coTecnico);
    redirect(`/chamados/${id}`);
  }

  async function handleAddComment(formData: FormData) {
    "use server";
    const text = formData.get("comentario") as string;
    if (text?.trim()) {
      await addComment(parseInt(id), text);
    }
    redirect(`/chamados/${id}`);
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-10 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs">
          <Link href="/" className="text-neutral-500 hover:text-white transition-colors">Painel</Link>
          <span className="text-neutral-700">/</span>
          <Link href="/?page=os" className="text-neutral-500 hover:text-white transition-colors">Chamados</Link>
          <span className="text-neutral-700">/</span>
          <span className="text-primary font-bold">#{os.nu_chamado}</span>
        </div>

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
                Chamado <span className="text-primary">#{os.nu_chamado}</span>
              </h1>
              <div className="flex gap-2">

                {session?.userParams?.isAdmin && (
                  <Link href={`/chamados/${os.co_seq_ordem_servico}/editar`} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                    Editar OS
                  </Link>
                )}
              </div>
            </div>
            <p className="text-neutral-500 text-xs uppercase tracking-widest mt-1">
              ID SQL: {os.co_seq_ordem_servico} • Tipo: {os.tipo?.ds_tipo_servico || 'Assistência Técnica'}
            </p>
          </div>
          <span className={`text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl border ${style.badge}`}>
            {style.label}
          </span>
        </div>

        {/* Main Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left — OS Details */}
          <div className="space-y-6">
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-black text-primary uppercase tracking-widest">Informações da OS</h3>

              <div className="space-y-3">
                <div>
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider">Cliente</p>
                  <p className="text-sm font-bold text-white">{os.cliente?.no_fantasia || os.cliente?.no_razao_social || os.cliente_pf?.no_pessoa || '—'}</p>
                  <p className="text-xs text-neutral-500 font-mono">{os.cliente?.nu_cnpj || ''}</p>
                </div>
                <div>
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider">Técnico Responsável</p>
                  <p className="text-sm font-bold text-white">{os.tecnico?.pessoa?.no_pessoa || 'Não atribuído'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider">Data de Abertura</p>
                  <p className="text-sm font-mono text-neutral-300">
                    {os.dt_inicio ? new Date(os.dt_inicio).toLocaleDateString('pt-BR') : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-neutral-500 uppercase tracking-wider">Data Limite</p>
                  <p className="text-sm font-mono text-neutral-300">
                    {os.dt_limite_atendimento ? new Date(os.dt_limite_atendimento).toLocaleDateString('pt-BR') : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Problem description */}
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-3">
              <h3 className="text-xs font-black text-primary uppercase tracking-widest">Problema Relatado</h3>
              <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-wrap">
                {os.ds_problema || 'Nenhuma descrição registrada.'}
              </p>
              {os.ds_sugestao && (
                <>
                  <h3 className="text-xs font-black text-emerald-400 uppercase tracking-widest pt-2">Sugestão</h3>
                  <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">{os.ds_sugestao}</p>
                </>
              )}
            </div>
          </div>

          {/* Right — Actions & Status */}
          <div className="space-y-6">
            {/* Manage Status & Transfer OS */}
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-black text-primary uppercase tracking-widest">Gerenciar OS (Status & Técnico)</h3>
              <form action={handleGerenciarChamado} className="flex flex-col gap-3">
                <div className="flex gap-2">
                  <select name="status" defaultValue={os.st_resolvido}
                    className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none">
                    <option value="N">🔴 Aberta</option>
                    <option value="E">🟡 Em Análise</option>
                    <option value="S">🟢 Concluída</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <select name="co_tecnico" defaultValue={os.co_tecnico_responsavel || ""}
                    className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none">
                    <option value="" disabled>Transferir para outro Técnico...</option>
                    {tecnicos.map((t: any) => (
                      <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>
                        👤 {t.pessoa?.no_pessoa}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="px-5 py-2.5 bg-primary hover:bg-primary/80 text-primary-foreground text-xs font-bold rounded-lg transition-colors uppercase tracking-wider">
                    Salvar
                  </button>
                </div>
              </form>
            </div>

            {/* Add Comment */}
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-black text-primary uppercase tracking-widest">Novo Comentário</h3>
              <form action={handleAddComment} className="space-y-3">
                <textarea name="comentario" rows={3} required
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-4 py-3 text-sm text-white focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none"
                  placeholder="Adicione uma observação..." />
                <button type="submit" className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors uppercase tracking-wider">
                  💬 Adicionar Comentário
                </button>
              </form>
            </div>

            {/* Interventions */}
            <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-black text-primary uppercase tracking-widest">
                Intervenções ({os.intervencoes?.length || 0})
              </h3>

              {/* Register + List Interventions (client component handles both) */}
              <RegisterIntervencao
                osId={os.co_seq_ordem_servico}
                techId={currentTechId}
                tecnicos={tecnicos}
                veiculos={veiculos}
                osDataInicio={os.dt_inicio}
                intervencoes={os.intervencoes || []}
              />
            </div>

            {/* Media Manager Section */}
            <MediaManager osId={os.co_seq_ordem_servico} />
          </div>
        </div>

        {/* Comments Timeline */}
        {os.comentarios?.length > 0 && (
          <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-black text-primary uppercase tracking-widest">
              Histórico de Comentários ({os.comentarios.length})
            </h3>
            <div className="space-y-3">
              {os.comentarios.map((c: any) => (
                <div key={c.co_seq_comentario} className="flex gap-3 items-start">
                  <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm text-neutral-200">{c.ds_comentario}</p>
                    <p className="text-[10px] text-neutral-500 font-mono mt-1">
                      {new Date(c.dt_comentario).toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Back link */}
        <div className="pt-4">
          <Link href="/dashboard" className="text-primary text-xs font-bold uppercase tracking-widest hover:text-white transition-colors">
            ← Voltar ao Painel de Chamados
          </Link>
        </div>
      </div>
    </div>
  );
}

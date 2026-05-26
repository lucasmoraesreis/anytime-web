import { getOrdensDeServico, getFuncionarios } from "@/app/actions/system.actions";
import { OsListClient } from "../OsListClient";

export default async function RelatorioAtendimentos() {
  const [result, fRes] = await Promise.all([
    getOrdensDeServico(false, { status: "all", pageSize: 500 }),
    getFuncionarios(),
  ]);
  
  const ordens = result.success ? (result as any).data : [];
  const tecnicos = fRes.success ? (fRes as any).data : [];

  const mappedOrdens = ordens.map((o: any) => {
    // Concatenar todas as intervenções em texto
    const intervencoes = o.intervencoes || [];
    const intervencaoTexto = intervencoes.map((iv: any) => {
      const tecNome = iv.funcionario?.pessoa?.no_pessoa || '';
      const data = iv.dt_intervencao ? new Date(iv.dt_intervencao).toLocaleDateString("pt-BR") : '';
      const obs = iv.ds_observacao || '';
      return `${data}${tecNome ? ` - ${tecNome}` : ''}${obs ? `: ${obs}` : ''}`;
    }).join(' | ');

    return {
      ...o,
      id: o.co_seq_ordem_servico,
      no_razao_social: o.cliente?.no_razao_social || o.cliente?.no_fantasia || 'Desconhecido',
      no_pessoa_tecnico: o.tecnico?.pessoa?.no_pessoa || 'Não atribuído',
      ds_tipo_servico: o.tipo?.ds_tipo_servico || 'Assistência Técnica',
      dt_inicio: o.dt_inicio ? new Date(o.dt_inicio).toISOString().split('T')[0] : '---',
      ds_intervencao: intervencaoTexto || '—',
    };
  });

  return (
    <OsListClient
      ordens={mappedOrdens as any}
      tecnicos={tecnicos as any}
      titulo="Relatório de Atendimentos"
      descricao="Listagem completa de todas as Ordens de Serviço com intervenções dos técnicos."
      modo="todas"
    />
  );
}

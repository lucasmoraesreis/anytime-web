import { getOrdensDeServico, getFuncionarios } from "@/app/actions/system.actions";
import { ChamadosGeralClient } from "./ChamadosGeralClient";

export default async function ChamadosGeralPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}) {
  const params = await searchParams;
  const status = params.status as any;
  const techId = params.techId ? parseInt(params.techId) : undefined;
  const dataInicio = params.dataInicio;
  const dataFim = params.dataFim;
  const ano = params.ano ? parseInt(params.ano) : undefined;
  const page = params.page ? parseInt(params.page) : 1;

  // Chamamos false para NÃO filtrar apenas do técnico atual. Retornar TODOS.
  const result = await getOrdensDeServico(false, {
    status,
    techId,
    dataInicio,
    dataFim,
    ano,
    page,
    pageSize: 50,
  });
  
  const ordens = result.success ? (result as any).data : [];
  const totalCount = (result as any).totalCount || 0;
  const totalPages = (result as any).totalPages || 1;

  const fRes = await getFuncionarios();
  const tecnicos = fRes.success ? (fRes as any).data : [];

  return (
    <ChamadosGeralClient 
      ordens={ordens as any} 
      tecnicos={tecnicos as any} 
      totalCount={totalCount}
      totalPages={totalPages}
      currentPage={page}
    />
  );
}

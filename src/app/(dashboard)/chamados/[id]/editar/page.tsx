import { getServiceOrderById } from "@/app/actions/os";
import {
  getPessoasJuridicas,
  getPessoasFisicas,
  getFuncionarios,
  getTiposServico,
} from "@/app/actions/db-actions";
import { EditOSClient } from "./EditOsClient";
import { notFound } from "next/navigation";

export const metadata = {
  title: 'Editar O.S. | Anytime',
};

export default async function EditOSPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const osId = parseInt(resolvedParams.id);
  
  if (isNaN(osId)) {
    notFound();
  }

  const [osData, pjRes, pfRes, funcRes, tsRes] = await Promise.all([
    getServiceOrderById(osId),
    getPessoasJuridicas(),
    getPessoasFisicas(),
    getFuncionarios(),
    getTiposServico(),
  ]);

  if (!osData) {
    notFound();
  }

  const empresas = pjRes.success ? pjRes.data : [];
  const pessoas = pfRes.success ? pfRes.data : [];
  const tecnicos = funcRes.success ? funcRes.data : [];
  const tipos = tsRes.success ? tsRes.data : [];

  return (
    <EditOSClient 
      os={osData}
      empresas={empresas}
      pessoas={pessoas}
      tecnicos={tecnicos}
      tipos={tipos}
    />
  );
}

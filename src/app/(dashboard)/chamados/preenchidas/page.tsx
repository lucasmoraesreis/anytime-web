import { getServiceOrdersPreenchidas } from "@/app/actions/os";
import { getFuncionarios } from "@/app/actions/system.actions";
import { OsListClient } from "../OsListClient";

export default async function OSPreenchidas() {
  const [ordens, fRes] = await Promise.all([
    getServiceOrdersPreenchidas(),
    getFuncionarios(),
  ]);

  const tecnicos = fRes.success ? fRes.data : [];

  return (
    <OsListClient
      ordens={ordens as any}
      tecnicos={tecnicos as any}
      titulo="O.S. Preenchidas"
      descricao="Ordens de Serviço que já receberam intervenções dos técnicos"
      modo="preenchidas"
    />
  );
}

import { getServiceOrders } from "@/app/actions/os";
import { getFuncionarios } from "@/app/actions/system.actions";
import { OsListClient } from "../OsListClient";

export default async function OSFechadasPage() {
  const [ordens, fRes] = await Promise.all([
    getServiceOrders("closed"),
    getFuncionarios(),
  ]);
  const tecnicos = fRes.success ? fRes.data : [];

  return (
    <OsListClient
      ordens={ordens as any}
      tecnicos={tecnicos as any}
      titulo="O.S. Fechadas"
      descricao="Ordens de Serviço concluídas e encerradas"
      modo="fechadas"
    />
  );
}

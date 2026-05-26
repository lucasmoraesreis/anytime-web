import { getServiceOrders } from "@/app/actions/os";
import { getFuncionarios } from "@/app/actions/system.actions";
import { OsListClient } from "../OsListClient";
import Link from "next/link";

export default async function OSAbertasPage() {
  const [ordens, fRes] = await Promise.all([
    getServiceOrders("open"),
    getFuncionarios(),
  ]);
  const tecnicos = fRes.success ? fRes.data : [];

  return (
    <OsListClient
      ordens={ordens as any}
      tecnicos={tecnicos as any}
      titulo="O.S. em Aberto"
      descricao="Todas as Ordens de Serviço aguardando resolução"
      modo="abertas"
    />
  );
}

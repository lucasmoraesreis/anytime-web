import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getVeiculos } from "@/app/actions/veiculo.actions";
import { getCurrentUserPermissions } from "@/app/actions/permissions.actions";
import { VeiculoClient } from "./VeiculoClient";

export default async function VeiculoPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const perms = await getCurrentUserPermissions();
  if (!perms.success) redirect("/dashboard");
  if (!perms.isAdmin && !perms.modulos?.includes("MANUTENÇÃO") && !perms.modulos?.includes("Veículo")) {
    redirect("/dashboard");
  }

  const result = await getVeiculos();
  const data = result.success ? result.data || [] : [];

  return <VeiculoClient veiculos={data} />;
}

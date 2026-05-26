import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getGasolinaHistorico } from "@/app/actions/gasolina.actions";
import { getCurrentUserPermissions } from "@/app/actions/permissions.actions";
import { GasolinaClient } from "./GasolinaClient";

export default async function GasolinaPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const perms = await getCurrentUserPermissions();
  if (!perms.success) redirect("/dashboard");
  if (!perms.isAdmin && !perms.modulos?.includes("MANUTENÇÃO") && !perms.modulos?.includes("Gasolina")) {
    redirect("/dashboard");
  }

  const result = await getGasolinaHistorico();
  const data = result.success ? result.data || [] : [];

  return <GasolinaClient historico={data} />;
}

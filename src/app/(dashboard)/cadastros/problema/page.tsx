import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { ProblemaClient } from "./ProblemaClient";
import { getProblemasHierarchy } from "@/app/actions/problema.actions";
import { getCurrentUserPermissions } from "@/app/actions/permissions.actions";

export default async function ProblemaPage() {
  const session = await getSession();
  if (!session) redirect("/");

  // Verificação de segurança: Modulo MANUTENÇÃO ou Problema
  const perms = await getCurrentUserPermissions();
  if (!perms.success) redirect("/dashboard");
  if (!(perms as any).isAdmin && !(perms as any).modulos?.includes("MANUTENÇÃO") && !(perms as any).modulos?.includes("Problema")) {
    redirect("/dashboard");
  }

  const result = await getProblemasHierarchy();
  const tree = result.success ? (result as any).data || [] : [];

  return <ProblemaClient categorias={tree} />;
}

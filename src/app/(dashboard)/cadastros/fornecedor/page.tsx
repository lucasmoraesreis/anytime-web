import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getFornecedores } from "@/app/actions/fornecedor.actions";
import { getCurrentUserPermissions } from "@/app/actions/permissions.actions";
import { FornecedorClient } from "./FornecedorClient";

export default async function FornecedorPage() {
  const session = await getSession();
  if (!session) redirect("/");

  const perms = await getCurrentUserPermissions();
  if (!perms.success) redirect("/dashboard");
  if (!perms.isAdmin && !perms.modulos?.includes("MANUTENÇÃO") && !perms.modulos?.includes("Fornecedor")) {
    redirect("/dashboard");
  }

  const result = await getFornecedores();
  const data = result.success ? result.data || [] : [];

  return <FornecedorClient fornecedores={data} />;
}

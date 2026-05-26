import { getClientes } from "@/app/actions/system.actions";
import { ClientesClient } from "./ClientesClient";

export default async function ClientesPage() {
  const result = await getClientes();
  const clientes = result.success ? (result.data ?? []) : [];

  return <ClientesClient clientes={clientes} />;
}

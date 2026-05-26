import { getUsuarios, getClientes } from "@/app/actions/system.actions";
import { UsuarioClient } from "./UsuarioClient";

export default async function UsuarioPage() {
  const result = await getUsuarios();
  const usuarios = result.success ? result.data : [];

  const cResult = await getClientes();
  const todasEmpresas = cResult.success ? cResult.data : [];

  return <UsuarioClient usuarios={usuarios as any} todasEmpresas={todasEmpresas as any} />;
}

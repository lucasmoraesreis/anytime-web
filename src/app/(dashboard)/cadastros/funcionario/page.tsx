import { getFuncionarios, getTiposFuncionario } from "@/app/actions/system.actions";
import { FuncionarioClient } from "./FuncionarioClient";

export default async function FuncionarioPage() {
  const result = await getFuncionarios();
  const funcionarios = result.success ? result.data : [];

  const fTipos = await getTiposFuncionario();
  const tipos = fTipos.success ? fTipos.data : [];

  return <FuncionarioClient funcionarios={funcionarios as any} tiposFuncionario={tipos as any} />;
}

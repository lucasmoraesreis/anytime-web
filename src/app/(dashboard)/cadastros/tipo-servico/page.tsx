import { getTiposServico } from "@/app/actions/tipo-servico.actions";
import { TipoServicoClient } from "./TipoServicoClient";

export default async function TipoServicoPage() {
  const result = await getTiposServico();
  const tipos = result.success ? (result.data ?? []) : [];

  return <TipoServicoClient tipos={tipos as any} />;
}

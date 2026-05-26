import { getPessoas } from "@/app/actions/system.actions";
import { PessoaFisicaClient } from "./PessoaFisicaClient";

export default async function PessoaPage() {
  const result = await getPessoas();
  const pessoas = result.success ? ((result as any).data ?? []) : [];

  return <PessoaFisicaClient pessoas={pessoas} />;
}

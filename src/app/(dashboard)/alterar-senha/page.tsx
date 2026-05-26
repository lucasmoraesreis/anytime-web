import { getMyLogin } from "@/app/actions/password";
import { AlterarSenhaClient } from "./AlterarSenhaClient";
import { redirect } from "next/navigation";

export default async function AlterarSenhaPage() {
  const result = await getMyLogin();

  if (!result.success) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-neutral-900 text-neutral-100 p-8 font-sans">
      <div className="max-w-xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1
            className="text-4xl font-black tracking-tight text-white mb-2"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            Alterar Senha
          </h1>
          <p className="text-neutral-400">
            Atualize sua chave de segurança para acesso ao sistema
          </p>
        </div>

        <AlterarSenhaClient login={result.login ?? ""} />
      </div>
    </div>
  );
}

import { getMyData } from "@/app/actions/mydata";
import { getTiposTelefone } from "@/app/actions/system.actions";
import { MeusDadosClient } from "./MeusDadosClient";
import { redirect } from "next/navigation";

export default async function MeusDadosPage() {
  const [myDataResult, tiposResult] = await Promise.all([
    getMyData(),
    getTiposTelefone(),
  ]);

  if (!myDataResult.success) {
    redirect("/login");
  }

  const tiposTelefone = tiposResult.success ? (tiposResult as any).data ?? [] : [];

  return (
    <div className="min-h-screen bg-background text-foreground p-8 font-sans transition-colors duration-500">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1
            className="text-4xl font-black tracking-tight text-foreground mb-2"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            Meus Dados Pessoais
          </h1>
          <p className="text-muted-foreground">
            Informações do seu cadastro no sistema
          </p>
        </div>

        <MeusDadosClient
          userData={(myDataResult as any).data!}
          tiposTelefone={tiposTelefone ?? []}
        />
      </div>
    </div>
  );
}

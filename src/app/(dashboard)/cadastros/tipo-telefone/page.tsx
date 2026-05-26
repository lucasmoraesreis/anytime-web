import { getTiposTelefone } from "@/app/actions/system.actions";
import { TipoTelefoneClient } from "./TipoTelefoneClient";
import { getSession } from "@/lib/session";
import { AlertTriangle } from "lucide-react";

export default async function TipoTelefonePage() {
  const session = await getSession();
  const isAdmin = session?.userParams?.isAdmin;

  if (!isAdmin) {
    return (
      <div className="p-8 text-neutral-100 flex items-center justify-center min-h-[400px]">
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-8 max-w-md text-center">
          <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Acesso Negado</h2>
          <p className="text-sm text-neutral-400">
            Apenas usuários administradores / gerentes podem alterar os tipos base de telefone.
          </p>
        </div>
      </div>
    );
  }

  const result = await getTiposTelefone();
  const tipos = result.success ? result.data : [];

  return <TipoTelefoneClient tipos={tipos as any} />;
}

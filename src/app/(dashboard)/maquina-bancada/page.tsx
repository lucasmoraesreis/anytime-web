import { getWorkbenchMachines } from "@/app/actions/workbench.actions";
import { getClientes } from "@/app/actions/system.actions";
import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import WorkbenchClient from "./WorkbenchClient";

export const metadata = {
  title: "Máquina de Bancada | Anytime O.S.",
};

export default async function WorkbenchPage() {
  const [machinesRes, clientesRes, rawTechs] = await Promise.all([
    getWorkbenchMachines(),
    getClientes(),
    prisma.tb_funcionario.findMany({
      where: { st_ativo: "S" },
      include: { pessoa: true },
      orderBy: { co_seq_funcionario: "asc" },
    }),
  ]);

  const initialMachines = machinesRes.success ? machinesRes.machines : [];
  const clientes = clientesRes.success ? (clientesRes as any).data ?? [] : [];
  const tecnicos = serializePrisma(rawTechs);

  return (
    <WorkbenchClient 
      initialMachines={initialMachines} 
      clientes={clientes}
      tecnicos={tecnicos}
    />
  );
}

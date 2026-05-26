import { getProposals } from "@/app/actions/proposals.actions";
import { getClientes } from "@/app/actions/system.actions";
import ProposalsClient from "./ProposalsClient";

export const metadata = {
  title: "Propostas Rápidas | Anytime O.S.",
};

export default async function ProposalsPage() {
  const [proposalsRes, clientesRes] = await Promise.all([
    getProposals(),
    getClientes(),
  ]);

  const initialProposals = proposalsRes.success ? proposalsRes.proposals : [];
  const clientes = clientesRes.success ? (clientesRes as any).data ?? [] : [];

  return (
    <ProposalsClient 
      initialProposals={initialProposals} 
      clientes={clientes}
    />
  );
}

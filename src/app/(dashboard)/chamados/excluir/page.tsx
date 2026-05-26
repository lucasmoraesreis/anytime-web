import { getServiceOrders } from "@/app/actions/os";
import { ExcluirOSClient } from "./ExcluirOSClient";

export default async function ExcluirOSPage() {
  // Fetch ALL orders (open + closed) to allow admin to delete any
  const [abertas, fechadas] = await Promise.all([
    getServiceOrders("open"),
    getServiceOrders("closed"),
  ]);

  const todasOrdens = [...abertas, ...fechadas].sort(
    (a, b) => b.co_seq_ordem_servico - a.co_seq_ordem_servico
  );

  return <ExcluirOSClient ordens={todasOrdens as any} />;
}

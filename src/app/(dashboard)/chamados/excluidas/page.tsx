import { getOrdensExcluidas } from "@/app/actions/system.actions";
import { ExcluidasClient } from "./ExcluidasClient";

export default async function OSExcluidasPage() {
  const result = await getOrdensExcluidas();
  const ordens = result.success && 'data' in result ? result.data : [];

  return <ExcluidasClient ordens={ordens as any} />;
}

import { ensureAdmin } from "@/lib/auth-guards";
import MarketingClient from "./MarketingClient";
import { getMarketingTargets } from "@/app/actions/marketing.actions";

export const metadata = {
  title: 'Mala Direta | Anytime',
};

export default async function MarketingPage() {
  await ensureAdmin();

  const targets = await getMarketingTargets();

  return <MarketingClient initialTargets={targets} />;
}

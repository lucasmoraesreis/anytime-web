import { getClientes } from '@/app/actions/system.actions';
import { ReportsDashboard } from '@/components/ReportsDashboard';

export const metadata = {
  title: 'Dashboard de Relatórios | Anytime',
  description: 'Dashboard analítico com gráficos interativos e exportação PDF profissional.',
};

export default async function RelatoriosDashboardPage() {
  const clientesRes = await getClientes();
  const clientes = clientesRes.success ? (clientesRes as any).data : [];

  return (
    <ReportsDashboard
      clientes={clientes.map((c: any) => ({
        co_seq_pessoa_juridica: c.co_seq_pessoa_juridica,
        no_razao_social: c.no_razao_social,
        nu_cnpj: c.nu_cnpj ?? '-',
      }))}
    />
  );
}

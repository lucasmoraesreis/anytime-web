import { getClientes } from '@/app/actions/system.actions';
import { RelatorioVisitasMensais } from '@/components/RelatorioVisitasMensais';

export const metadata = {
  title: 'Relatório de Visitas Mensais | Anytime',
};

export default async function RelatorioVisitasMensaisPage() {
  const clientesRes = await getClientes();
  const clientes = clientesRes.success ? (clientesRes as any).data : [];

  return (
    <RelatorioVisitasMensais
      clientes={clientes.map((c: any) => ({
        co_seq_pessoa_juridica: c.co_seq_pessoa_juridica,
        no_razao_social: c.no_razao_social,
        nu_cnpj: c.nu_cnpj ?? '-',
      }))}
    />
  );
}

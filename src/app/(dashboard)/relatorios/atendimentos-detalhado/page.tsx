import { getClientes } from '@/app/actions/system.actions';
import { RelatorioAtendimentos } from '@/components/RelatorioAtendimentos';

export const metadata = {
  title: 'Relatório de Atendimentos | Anytime',
};

export default async function RelatorioAtendimentosPage() {
  const clientesRes = await getClientes();
  const clientes = clientesRes.success ? (clientesRes as any).data : [];

  return (
    <RelatorioAtendimentos
      clientes={clientes.map((c: any) => ({
        co_seq_pessoa_juridica: c.co_seq_pessoa_juridica,
        no_razao_social: c.no_razao_social,
        nu_cnpj: c.nu_cnpj ?? '-',
      }))}
    />
  );
}

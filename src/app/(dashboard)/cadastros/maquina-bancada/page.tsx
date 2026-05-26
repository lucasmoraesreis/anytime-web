import { MaquinaBancadaClient } from './MaquinaBancadaClient';
import { getMaquinasBancada } from '@/app/actions/maquina-bancada.actions';
import { getPessoasJuridicas } from '@/app/actions/db-actions';
import { getFuncionarios } from '@/app/actions/db-actions';

export const metadata = {
  title: 'Máquinas de Bancada | Anytime',
};

export default async function MaquinaBancadaPage() {
  const [maquinasRes, clientesRes, funcionariosRes] = await Promise.all([
    getMaquinasBancada(),
    getPessoasJuridicas(),
    getFuncionarios(),
  ]);

  const maquinas = maquinasRes.success && Array.isArray(maquinasRes.data) ? maquinasRes.data : [];
  const clientes = clientesRes.success && Array.isArray(clientesRes.data) ? clientesRes.data : [];
  const funcionarios = funcionariosRes.success && Array.isArray(funcionariosRes.data) ? funcionariosRes.data : [];

  return (
    <MaquinaBancadaClient 
      initialData={maquinas} 
      clientes={clientes} 
      funcionarios={funcionarios} 
    />
  );
}

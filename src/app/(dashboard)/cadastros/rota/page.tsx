import { getRotas, getFuncionariosAtivos, getVeiculos, getClientesAtivos, getUltimaCotacaoGasolina, getOrdensAbertas } from "@/app/actions/rota.actions";
import { RotaClient } from "./RotaClient";

export default async function RotaPage() {
  const [rotasRes, funcRes, veicRes, cliRes, gasRes, osRes] = await Promise.all([
    getRotas(),
    getFuncionariosAtivos(),
    getVeiculos(),
    getClientesAtivos(),
    getUltimaCotacaoGasolina(),
    getOrdensAbertas(),
  ]);

  return (
    <RotaClient
      rotas={(rotasRes.success && (rotasRes as any).data ? (rotasRes as any).data : []) as any}
      funcionarios={(funcRes.success && (funcRes as any).data ? (funcRes as any).data : []) as any}
      veiculos={(veicRes.success && (veicRes as any).data ? (veicRes as any).data : []) as any}
      clientes={(cliRes.success && (cliRes as any).data ? (cliRes as any).data : []) as any}
      ultimaGasolina={(gasRes.success && (gasRes as any).data ? (gasRes as any).data : null) as any}
      ordensServico={(osRes.success && osRes.data ? osRes.data : []) as any}
    />
  );
}

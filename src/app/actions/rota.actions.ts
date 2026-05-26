"use server";

import { ensureAuthenticated, ensureAdmin } from "@/lib/auth-guards";
import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";

async function requireAccess() {
  return await ensureAuthenticated();
}

export async function getRotas() {
  try {
    await requireAccess();
    
    // 1. Buscar rotas manuais (Apenas 2025+)
    const rotasManuais = await prisma.tb_rota.findMany({
      where: {
        dt_rota: { gte: new Date("2025-01-01T00:00:00.000Z") }
      },
      orderBy: { co_seq_rota: "desc" },
      include: {
        funcionario: { include: { pessoa: true } },
        veiculo: true,
        cliente: true,
        ordem_servico: true,
      },
    });

    // 2. Buscar intervenções com KM (Apenas 2025+)
    const intervencoes = await prisma.tb_intervencao.findMany({
      where: { 
        nu_deslocamento: { gt: 0 },
        dt_intervencao: { gte: new Date("2025-01-01T00:00:00.000Z") }
      },
      include: {
        funcionario: { include: { pessoa: true } },
        veiculo: true,
        ordem_servico: { include: { cliente: true } }
      },
      orderBy: { dt_intervencao: "desc" },
    });

    // 3. Mapear intervenções para o formato de Rota
    const rotasInterv = intervencoes.map(i => ({
      co_seq_rota: -i.co_seq_intervencao,
      co_funcionario: i.co_funcionario,
      co_veiculo: i.co_veiculo,
      co_cliente: i.ordem_servico.co_cliente,
      co_ordem_servico: i.co_ordem_servico,
      dt_rota: i.dt_intervencao,
      nu_km_inicial: null,
      nu_km_final: null,
      nu_deslocamento: i.nu_deslocamento,
      ds_rota: `Atendimento O.S. ${i.ordem_servico.nu_chamado}`,
      ds_destino: i.ordem_servico.cliente?.no_razao_social || "N/A",
      funcionario: i.funcionario,
      veiculo: i.veiculo,
      cliente: i.ordem_servico.cliente,
      ordem_servico: i.ordem_servico,
      isIntervencao: true
    }));

    // 4. Unificar e ordenar
    const allData = [...rotasManuais, ...rotasInterv].sort((a: any, b: any) => 
      new Date(b.dt_rota!).getTime() - new Date(a.dt_rota!).getTime()
    );

    return serializePrisma({ success: true, data: allData });
  } catch (e: any) {
    console.error("Erro em getRotas:", e);
    return { success: false, error: e.message };
  }
}

export async function createRota(formData: FormData) {
  try {
    await requireAccess();
    const co_funcionario = formData.get("co_funcionario") ? parseInt(formData.get("co_funcionario") as string) : null;
    const co_veiculo = formData.get("co_veiculo") ? parseInt(formData.get("co_veiculo") as string) : null;
    const co_cliente = formData.get("co_cliente") ? parseInt(formData.get("co_cliente") as string) : null;
    const co_ordem_servico = formData.get("co_ordem_servico") ? parseInt(formData.get("co_ordem_servico") as string) : null;
    const dt_rota_str = formData.get("dt_rota") as string;
    const nu_km_inicial = formData.get("nu_km_inicial") ? parseInt(formData.get("nu_km_inicial") as string) : null;
    const nu_km_final = formData.get("nu_km_final") ? parseInt(formData.get("nu_km_final") as string) : null;
    const ds_destino = formData.get("ds_destino") as string || null;
    const ds_rota = formData.get("ds_rota") as string || null;

    let dt_rota = null;
    if (dt_rota_str) {
      dt_rota = new Date(dt_rota_str);
      dt_rota.setHours(12, 0, 0, 0);
    }

    const data = await prisma.tb_rota.create({
      data: { co_funcionario, co_veiculo, co_cliente, co_ordem_servico, dt_rota, nu_km_inicial, nu_km_final, ds_destino, ds_rota }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateRota(id: number, formData: FormData) {
  try {
    await requireAccess();
    const co_funcionario = formData.get("co_funcionario") ? parseInt(formData.get("co_funcionario") as string) : null;
    const co_veiculo = formData.get("co_veiculo") ? parseInt(formData.get("co_veiculo") as string) : null;
    const co_cliente = formData.get("co_cliente") ? parseInt(formData.get("co_cliente") as string) : null;
    const co_ordem_servico = formData.get("co_ordem_servico") ? parseInt(formData.get("co_ordem_servico") as string) : null;
    const dt_rota_str = formData.get("dt_rota") as string;
    const nu_km_inicial = formData.get("nu_km_inicial") ? parseInt(formData.get("nu_km_inicial") as string) : null;
    const nu_km_final = formData.get("nu_km_final") ? parseInt(formData.get("nu_km_final") as string) : null;
    const ds_destino = formData.get("ds_destino") as string || null;
    const ds_rota = formData.get("ds_rota") as string || null;

    let dt_rota = null;
    if (dt_rota_str) {
      dt_rota = new Date(dt_rota_str);
      dt_rota.setHours(12, 0, 0, 0);
    }

    const data = await prisma.tb_rota.update({
      where: { co_seq_rota: id },
      data: { co_funcionario, co_veiculo, co_cliente, co_ordem_servico, dt_rota, nu_km_inicial, nu_km_final, ds_destino, ds_rota }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteRota(id: number) {
  try {
    await ensureAdmin();
    await prisma.tb_rota.delete({ where: { co_seq_rota: id } });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getRotasReport(filters?: {
  co_funcionario?: number;
  dataInicio?: string;
  dataFim?: string;
}) {
  try {
    await requireAccess();
    
    // 1. Filtros para Rotas Manuais
    const whereRota: any = {
      dt_rota: { gte: new Date("2025-01-01T00:00:00.000Z") }
    };
    if (filters?.co_funcionario) whereRota.co_funcionario = filters.co_funcionario;
    if (filters?.dataInicio || filters?.dataFim) {
      whereRota.dt_rota = {};
      if (filters.dataInicio) whereRota.dt_rota.gte = new Date(filters.dataInicio);
      if (filters.dataFim) {
        const end = new Date(filters.dataFim);
        end.setHours(23, 59, 59, 999);
        whereRota.dt_rota.lte = end;
      }
    }

    const rotasManuais = await prisma.tb_rota.findMany({
      where: whereRota,
      orderBy: { dt_rota: "desc" },
      include: {
        funcionario: { include: { pessoa: true } },
        veiculo: true,
        cliente: true,
        ordem_servico: true,
      },
    });

    // 2. Filtros para Intervenções (KM)
    const whereInterv: any = { 
      nu_deslocamento: { gt: 0 },
      dt_intervencao: { gte: new Date("2025-01-01T00:00:00.000Z") }
    };
    if (filters?.co_funcionario) whereInterv.co_funcionario = filters.co_funcionario;
    if (filters?.dataInicio || filters?.dataFim) {
      whereInterv.dt_intervencao = {};
      if (filters.dataInicio) whereInterv.dt_intervencao.gte = new Date(filters.dataInicio);
      if (filters.dataFim) {
        const end = new Date(filters.dataFim);
        end.setHours(23, 59, 59, 999);
        whereInterv.dt_intervencao.lte = end;
      }
    }

    const intervencoes = await prisma.tb_intervencao.findMany({
      where: whereInterv,
      include: {
        funcionario: { include: { pessoa: true } },
        veiculo: true,
        ordem_servico: { include: { cliente: true } }
      },
      orderBy: { dt_intervencao: "desc" },
    });

    // 3. Mapear Intervenções
    const rotasInterv = intervencoes.map(i => ({
      co_seq_rota: -i.co_seq_intervencao,
      co_funcionario: i.co_funcionario,
      co_veiculo: i.co_veiculo,
      co_cliente: i.ordem_servico.co_cliente,
      co_ordem_servico: i.co_ordem_servico,
      dt_rota: i.dt_intervencao,
      nu_km_inicial: null,
      nu_km_final: null,
      nu_deslocamento: i.nu_deslocamento,
      ds_rota: `Atendimento O.S. ${i.ordem_servico.nu_chamado}`,
      ds_destino: i.ordem_servico.cliente?.no_razao_social || "N/A",
      funcionario: i.funcionario,
      veiculo: i.veiculo,
      cliente: i.ordem_servico.cliente,
      ordem_servico: i.ordem_servico,
      isIntervencao: true
    }));

    // 4. Merge
    const allData = [...rotasManuais, ...rotasInterv].sort((a: any, b: any) => 
      new Date(b.dt_rota!).getTime() - new Date(a.dt_rota!).getTime()
    );

    return serializePrisma({ success: true, data: allData });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getOrdensAbertas() {
  try {
    await requireAccess();
    const data = await prisma.tb_ordem_servico.findMany({
      where: { st_resolvido: "N" },
      orderBy: { nu_chamado: "desc" },
      select: {
        co_seq_ordem_servico: true,
        nu_chamado: true,
        cliente: { select: { no_razao_social: true } }
      }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getFuncionariosComVeiculo() {
  try {
    await requireAccess();
    // Relatório só deve mostrar quem tem carro cadastrado E rotas cadastradas
    const data = await prisma.tb_funcionario.findMany({
      where: {
        st_ativo: "S",
        // @ts-ignore
        st_veiculo_proprio: "S", // Tem carro cadastrado no perfil
        rotas: { some: {} },      // Tem rotas cadastradas no sistema
      },
      include: { pessoa: true },
      orderBy: { pessoa: { no_pessoa: "asc" } },
    });

    return serializePrisma({ success: true, data });
  } catch (e: any) {

    return { success: false, error: e.message };
  }
}

export async function getFuncionariosAtivos() {
  try {
    await requireAccess();
    const data = await prisma.tb_funcionario.findMany({
      where: { st_ativo: "S" },
      include: { pessoa: true },
      orderBy: { pessoa: { no_pessoa: "asc" } },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getVeiculos() {
  try {
    await requireAccess();
    const data = await prisma.tb_veiculo.findMany({
      orderBy: { ds_modelo: "asc" },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getClientesAtivos() {
  try {
    await requireAccess();
    const data = await prisma.tb_pessoa_juridica.findMany({
      orderBy: { no_razao_social: "asc" },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getUltimaCotacaoGasolina() {
  try {
    await requireAccess();
    const data = await prisma.tb_gasolina.findFirst({
      orderBy: [
        { dt_gasolina: "desc" },
        { co_seq_gasolina: "desc" }
      ],
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
export async function setGasolinaPrice(valor: number) {
  try {
    await requireAccess();
    const data = await prisma.tb_gasolina.create({
      data: {
        dt_gasolina: new Date(),
        nu_valor: valor
      }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

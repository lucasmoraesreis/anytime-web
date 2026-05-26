"use server";

import prisma from "@/lib/prisma";
import { ensureAuthenticated } from "@/lib/auth-guards";

/**
 * Retorna o endereço de origem para calcular a rota do técnico.
 * Lógica: última intervenção do técnico hoje (excluindo a OS atual) → endereço do cliente.
 * Fallback: EMPRESA_ENDERECO do .env.
 */
export async function getOrigemDeslocamento(
  coFuncionario: number,
  coOrdemServico: number
): Promise<string> {
  try {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const amanha = new Date(hoje);
    amanha.setDate(amanha.getDate() + 1);

    const ultimaIntervencao = await (prisma.tb_intervencao as any).findFirst({
      where: {
        co_funcionario: coFuncionario,
        co_ordem_servico: { not: coOrdemServico },
        dt_intervencao: { gte: hoje, lt: amanha },
      },
      orderBy: { dt_intervencao: "desc" },
      include: {
        ordem_servico: {
          include: { cliente: true },
        },
      },
    });

    if (ultimaIntervencao?.ordem_servico?.cliente) {
      const c = ultimaIntervencao.ordem_servico.cliente;
      const partes = [c.ds_endereco, c.ds_bairro, c.ds_cidade, c.ds_uf].filter(Boolean);
      if (partes.length >= 2) return partes.join(", ");
    }
  } catch (err) {
    console.error("Error fetching origin:", err);
  }

  return process.env.EMPRESA_ENDERECO || "Brasília, DF";
}

/**
 * Calcula a distância entre dois endereços usando Google Maps Distance Matrix API.
 */
export async function calculateRouteDistance(
  origin: string,
  destination: string
): Promise<{ success: true; distanceKm: number } | { success: false; error: string }> {
  try {
    await ensureAuthenticated();
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      return { success: false, error: "Chave do Google Maps não configurada." };
    }

    if (!destination.trim()) {
      return { success: false, error: "Endereço de destino não disponível." };
    }

    const url = new URL("https://maps.googleapis.com/maps/api/distancematrix/json");
    url.searchParams.set("origins", origin);
    url.searchParams.set("destinations", destination);
    url.searchParams.set("key", apiKey);
    url.searchParams.set("language", "pt-BR");
    url.searchParams.set("units", "metric");

    const response = await fetch(url.toString(), { cache: "no-store" });
    if (!response.ok) {
      return { success: false, error: "Erro na requisição ao Google Maps." };
    }

    const json = await response.json();
    const element = json?.rows?.[0]?.elements?.[0];

    if (!element || element.status !== "OK") {
      return { success: false, error: "Não foi possível calcular a rota para este endereço." };
    }

    const distanceKm = Math.round(element.distance.value / 1000);
    return { success: true, distanceKm };
  } catch (error: any) {
    console.error("Maps API error:", error);
    return { success: false, error: "Falha ao processar cálculo de deslocamento." };
  }
}

/**
 * Orquestrador para cálculo automático de deslocamento.
 */
export async function autoCalculateDeslocamento(coFuncionario: number, coOrdemServico: number) {
  try {
    await ensureAuthenticated();
    const os = await prisma.tb_ordem_servico.findUnique({
      where: { co_seq_ordem_servico: coOrdemServico },
      include: { cliente: true },
    });

    if (!os) return { success: false, error: "OS não encontrada." };

    let destination = "";
    if (os.cliente) {
      const p = os.cliente;
      const partes = [p.ds_endereco, p.ds_bairro, p.ds_cidade, p.ds_uf].filter(Boolean);
      destination = partes.join(", ");
    }

    if (!destination.trim()) {
      return { success: false, error: "Cliente da OS não possui endereço completo cadastrado." };
    }

    const origin = await getOrigemDeslocamento(coFuncionario, coOrdemServico);
    return calculateRouteDistance(origin, destination);
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";

const handlers: Record<string, () => Promise<any[]>> = {
  tipo_telefone: () => prisma.tb_tipo_telefone.findMany({ orderBy: { ds_tipo_telefone: 'asc' } }),
  tipo_servico: () => prisma.tb_tipo_servico.findMany({ orderBy: { ds_tipo_servico: 'asc' } }),
  tipo_funcionario: () => prisma.tb_tipo_funcionario.findMany({ orderBy: { ds_tipo_funcionario: 'asc' } }),
  perfil: () => prisma.tb_perfil.findMany({ orderBy: { ds_perfil: 'asc' } }),
  categoria_problema: () => prisma.tb_categoria_problema.findMany({ orderBy: { ds_categoria_problema: 'asc' } }),
  veiculo: () => prisma.tb_veiculo.findMany({ orderBy: { ds_modelo: 'asc' } }),
  gasolina: () => prisma.tb_gasolina.findMany({ orderBy: { co_seq_gasolina: 'desc' } }),
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ type: string }> }
) {
  const { type } = await params;
  const handler = handlers[type];
  if (!handler) {
    return NextResponse.json({ error: "Tipo não suportado" }, { status: 400 });
  }
  try {
    const data = await handler();
    return NextResponse.json(serializePrisma({ data }));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

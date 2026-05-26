import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const [clientes, clientesPF, tecnicos, tipos, categorias] = await Promise.all([
      prisma.tb_pessoa_juridica.findMany({ orderBy: { no_razao_social: "asc" } }),
      prisma.tb_pessoa.findMany({ orderBy: { no_pessoa: "asc" } }),
      prisma.tb_funcionario.findMany({ include: { pessoa: true }, where: { st_ativo: "S" } }),
      prisma.tb_tipo_servico.findMany({ orderBy: { ds_tipo_servico: "asc" } }),
      prisma.tb_categoria_problema.findMany({ orderBy: { ds_categoria_problema: "asc" } }),
    ]);
    return NextResponse.json(serializePrisma({ clientes, clientesPF, tecnicos, tipos, categorias }));
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

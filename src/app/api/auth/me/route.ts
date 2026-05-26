import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.userParams) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const { id, pessoaId, role, isAdmin } = session.userParams;

    // Fetch real user name and login from DB
    let nome = session.userParams.nome || null;
    let login = null;
    if (id) {
      const user = await prisma.tb_usuario.findUnique({
        where: { co_seq_usuario: id as number },
        select: { ds_login: true, pessoa: { select: { no_pessoa: true } } },
      });
      if (user) {
        login = user.ds_login;
        if (user.pessoa?.no_pessoa) nome = user.pessoa.no_pessoa;
      }
    }

    // Get friendly role label
    let roleLabel = "Usuário";
    if (isAdmin) roleLabel = "Administrador";
    else if (role === "TECHNICIAN") roleLabel = "Técnico";
    else if (role === "CLIENT") roleLabel = "Cliente";

    return NextResponse.json({ id, nome: nome || "Usuário", login, role: roleLabel, isAdmin });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

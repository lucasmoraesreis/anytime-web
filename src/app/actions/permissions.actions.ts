"use server";

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { serializePrisma } from "@/lib/serialize";

// Enforce that only a "Gerente" can run these actions
import { ensureAdmin, ensureAuthenticated } from "@/lib/auth-guards";

// Enforce that only a "Gerente" can run these actions
async function requireGerente() {
  return await ensureAdmin();
}

export async function getCurrentUserPermissions() {
  try {
    const session = await ensureAuthenticated();
    const { isAdmin, id } = session.userParams;

    // Se for Admin, tem acesso a tudo
    if (isAdmin) {
      return serializePrisma({ success: true, isAdmin: true, modulos: [
        "MEUS DADOS", "Dados Pessoais", "Alterar Senha",
        "CLIENTES", "Pessoa Jurídica", "Pessoa Física",
        "MANUTENÇÃO", "Tipo de Telefone", "Tipo de Funcionário", "Tipo de Serviço", "Problema", "Fornecedor", "Veículo", "Gasolina",
        "ROTAS", "Gerenciar Rotas", "Relatório de KM",
        "CONTROLE DE O.S.", "O.S. Preenchidas", "Nova O.S.", "Relatório de Atendimentos", "O.S. Excluídas",
        "FUNCIONÁRIOS", "Lista de Funcionário", "Novo Cadastro",
        "RELATÓRIOS", "Relatório Funcionário", "Custo Geral", "Custo por Técnico", "Custo Cliente", "Agenda", "Gerencial", "Visão Geral",
      ] });
    }

    // Caso contrário, buscar as permissões atreladas ao tipo de funcionário do usuário
    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: id },
      include: {
        pessoa: {
          include: {
            funcionarios: {
              include: {
                tipo: {
                  include: {
                    permissoes: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!user || !user.pessoa?.funcionarios?.[0]) {
      return serializePrisma({ success: true, modulos: [] as string[], isAdmin: false });
    }

    const permissoes = user.pessoa.funcionarios[0].tipo?.permissoes || [];
    const modulosLiberados = permissoes.filter(p => p.st_acesso === "S").map(p => p.ds_modulo);

    return serializePrisma({ success: true, modulos: modulosLiberados, isAdmin: false });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getTipoFuncionarioComPermissoes() {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_funcionario.findMany({
      orderBy: { ds_tipo_funcionario: "asc" },
      include: {
        permissoes: true
      }
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateTipoFuncionarioPermissions(
  id: number,
  ds_tipo_funcionario: string,
  permissoes: { ds_modulo: string; st_acesso: string }[]
) {
  try {
    await requireGerente();

    // Perform inside a transaction
    const result = await prisma.$transaction(async (tx: any) => {
      // 1. Update the name
      const tipo = await tx.tb_tipo_funcionario.update({
        where: { co_seq_tipo_funcionario: id },
        data: { ds_tipo_funcionario }
      });

      // 2. Delete all previous permissions for this tipo
      await tx.tb_tipo_funcionario_permissao.deleteMany({
        where: { co_tipo_funcionario: id }
      });

      // 3. Insert new permissions (if any have "S")
      const activePerms = permissoes.filter((p) => p.st_acesso === "S");
      if (activePerms.length > 0) {
        await tx.tb_tipo_funcionario_permissao.createMany({
          data: activePerms.map((p) => ({
            co_tipo_funcionario: id,
            ds_modulo: p.ds_modulo,
            st_acesso: p.st_acesso,
          }))
        });
      }

      return tipo;
    });

    return serializePrisma({ success: true, data: result });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createTipoFuncionario(ds_tipo_funcionario: string) {
  try {
    await requireGerente();
    const data = await prisma.tb_tipo_funcionario.create({
      data: { ds_tipo_funcionario },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteTipoFuncionario(id: number) {
  try {
    await requireGerente();

    // Check if there are employees with this type
    const count = await prisma.tb_funcionario.count({
      where: { co_tipo_funcionario: id }
    });
    if (count > 0) {
      return { success: false, error: "Não é possível excluir. Existem funcionários vinculados a este tipo." };
    }

    await prisma.$transaction([
      prisma.tb_tipo_funcionario_permissao.deleteMany({
        where: { co_tipo_funcionario: id }
      }),
      prisma.tb_tipo_funcionario.delete({
        where: { co_seq_tipo_funcionario: id }
      })
    ]);

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

"use server";

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { serializePrisma } from "@/lib/serialize";
import crypto from "crypto";

import { ensureAdmin } from "@/lib/auth-guards";

async function requireAccess() {
  return await ensureAdmin();
}

export async function createFuncionarioFull(formData: FormData) {
  try {
    await requireAccess();
    
    const no_pessoa = formData.get("no_pessoa") as string;
    const nu_cpf = (formData.get("nu_cpf") as string) || null;
    const ds_email = (formData.get("ds_email") as string) || null;
    const co_tipo_funcionario = formData.get("co_tipo_funcionario") ? parseInt(formData.get("co_tipo_funcionario") as string) : null;
    const tp_funcionario = (formData.get("tp_funcionario") as string) || "F";
    const st_ativo = (formData.get("st_ativo") as string) || "S";
    const st_veiculo_proprio = (formData.get("st_veiculo_proprio") as string) || "N";
    const ds_modelo_veiculo_proprio = (formData.get("ds_modelo_veiculo_proprio") as string) || null;
    const nu_consumo_veiculo_proprio = formData.get("nu_consumo_veiculo_proprio") ? parseFloat(formData.get("nu_consumo_veiculo_proprio") as string) : null;

    // Login Data
    const ds_login = formData.get("ds_login") as string;
    const ds_senha = formData.get("ds_senha") as string;

    if (!no_pessoa) throw new Error("Nome da pessoa é obrigatório.");
    if (!ds_login) throw new Error("Nome de usuário (Login) é obrigatório.");
    if (!ds_senha) throw new Error("Senha é obrigatória.");

    const legacyHash = crypto.createHash("md5").update(ds_senha).digest("hex");

    const data = await prisma.$transaction(async (tx: any) => {
      // 1. Create pessoa
      const pessoa = await tx.tb_pessoa.create({
        data: {
          no_pessoa,
          nu_cpf,
          ds_email
        }
      });

      // 2. Create funcionario linking to pessoa
      const fun = await tx.tb_funcionario.create({
        data: {
          co_pessoa: pessoa.co_seq_pessoa,
          co_tipo_funcionario,
          tp_funcionario,
          st_ativo,
          st_veiculo_proprio,
          ds_modelo_veiculo_proprio,
          nu_consumo_veiculo_proprio,
        }
      });

      // 3. Create usuario
      await tx.tb_usuario.create({
        data: {
          co_pessoa: pessoa.co_seq_pessoa,
          ds_login: ds_login.toLowerCase().trim(),
          ds_senha: legacyHash,
          st_ativo: st_ativo
        }
      });

      return fun;
    });

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    if (e.code === 'P2002') return { success: false, error: "Este nome de usuário já está em uso." };
    return { success: false, error: e.message };
  }
}

export async function updateFuncionarioFull(co_funcionario: number, formData: FormData) {
  try {
    await requireAccess();
    
    const no_pessoa = formData.get("no_pessoa") as string;
    const nu_cpf = (formData.get("nu_cpf") as string) || null;
    const ds_email = (formData.get("ds_email") as string) || null;
    const co_tipo_funcionario = formData.get("co_tipo_funcionario") ? parseInt(formData.get("co_tipo_funcionario") as string) : null;
    const tp_funcionario = (formData.get("tp_funcionario") as string) || "F";
    const st_ativo = (formData.get("st_ativo") as string) || "S";
    const st_veiculo_proprio = (formData.get("st_veiculo_proprio") as string) || "N";
    const ds_modelo_veiculo_proprio = (formData.get("ds_modelo_veiculo_proprio") as string) || null;
    const nu_consumo_veiculo_proprio = formData.get("nu_consumo_veiculo_proprio") ? parseFloat(formData.get("nu_consumo_veiculo_proprio") as string) : null;

    // Login Data
    const ds_login = formData.get("ds_login") as string;
    const ds_senha = formData.get("ds_senha") as string;

    if (!no_pessoa) throw new Error("Nome da pessoa é obrigatório.");

    const fun = await prisma.tb_funcionario.findUnique({
      where: { co_seq_funcionario: co_funcionario }
    });

    if (!fun) throw new Error("Funcionário não encontrado.");

    const data = await prisma.$transaction(async (tx: any) => {
      // 1. Update pessoa
      await tx.tb_pessoa.update({
        where: { co_seq_pessoa: fun.co_pessoa },
        data: {
          no_pessoa,
          nu_cpf,
          ds_email
        }
      });

      // 2. Update funcionario
      const updatedFun = await tx.tb_funcionario.update({
        where: { co_seq_funcionario: co_funcionario },
        data: {
          co_tipo_funcionario,
          tp_funcionario,
          st_ativo,
          st_veiculo_proprio,
          ds_modelo_veiculo_proprio,
          nu_consumo_veiculo_proprio,
        }
      });

      // 3. Upsert user login/pass
      if (ds_login) {
        const userData: any = {
          ds_login: ds_login.toLowerCase().trim(),
          st_ativo: st_ativo
        };
        if (ds_senha) {
          userData.ds_senha = crypto.createHash("md5").update(ds_senha).digest("hex");
        }

        const existingUser = await tx.tb_usuario.findFirst({
          where: { co_pessoa: fun.co_pessoa }
        });

        if (existingUser) {
          await tx.tb_usuario.update({
            where: { co_seq_usuario: existingUser.co_seq_usuario },
            data: userData
          });
        } else {
          await tx.tb_usuario.create({
            data: {
              ...userData,
              co_pessoa: fun.co_pessoa,
              ds_senha: userData.ds_senha || crypto.createHash("md5").update("123456").digest("hex") // Fallback
            }
          });
        }
      }

      return updatedFun;
    });

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    if (e.code === 'P2002') return { success: false, error: "Este nome de usuário já está em uso." };
    return { success: false, error: e.message };
  }
}

export async function deleteFuncionario(id: number) {
  try {
    await requireAccess();
    const result = await prisma.$transaction(async (tx: any) => {
      const fun = await tx.tb_funcionario.findUnique({
        where: { co_seq_funcionario: id }
      });
      if (!fun) throw new Error("Não encontrado");
      
      // Delete tb_funcionario
      await tx.tb_funcionario.delete({
        where: { co_seq_funcionario: id }
      });

      return true;
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: "Este funcionário não pode ser apagado pois está atrelado a intervenções ou ordem de serviço." };
  }
}

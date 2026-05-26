"use server";

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { serializePrisma } from "@/lib/serialize";
import crypto from "crypto";
import { ensureAdmin } from "@/lib/auth-guards";
import { sendWelcomeEmail } from "@/app/actions/password";

async function requireAccess() {
  return await ensureAdmin();
}

export async function createUsuario(formData: FormData) {
  try {
    await requireAccess();
    
    const ds_login = formData.get("ds_login") as string;
    const ds_senha_raw = formData.get("ds_senha") as string;
    const st_ativo = (formData.get("st_ativo") as string) || "S";
    
    // Pessoa data
    const no_pessoa = formData.get("no_pessoa") as string;
    const nu_cpf = (formData.get("nu_cpf") as string) || null;
    const ds_email = (formData.get("ds_email") as string) || null;

    if (!ds_login || !ds_senha_raw || !no_pessoa) {
      throw new Error("Campos obrigatórios: Nome, Login e Senha.");
    }

    const ds_senha = crypto.createHash("md5").update(ds_senha_raw).digest("hex");

    const data = await prisma.$transaction(async (tx) => {
      const pessoa = await tx.tb_pessoa.create({
        data: {
          no_pessoa,
          nu_cpf,
          ds_email
        }
      });

      const user = await tx.tb_usuario.create({
        data: {
          co_pessoa: pessoa.co_seq_pessoa,
          ds_login,
          ds_senha,
          st_ativo
        }
      });

      return user;
    });

    // Send welcome email with credentials (non-blocking)
    if (ds_email) {
      sendWelcomeEmail({
        email: ds_email,
        login: ds_login,
        nomeCompleto: no_pessoa,
        tempPassword: ds_senha_raw,
      }).catch(err => console.error('[createUsuario] Welcome email failed:', err));
    }

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateUsuario(id: number, formData: FormData) {
  try {
    await requireAccess();
    
    const ds_login = formData.get("ds_login") as string;
    const ds_senha_raw = formData.get("ds_senha") as string;
    const st_ativo = (formData.get("st_ativo") as string) || "S";
    
    // Pessoa data
    const no_pessoa = formData.get("no_pessoa") as string;
    const nu_cpf = (formData.get("nu_cpf") as string) || null;
    const ds_email = (formData.get("ds_email") as string) || null;

    if (!ds_login || !no_pessoa) {
      throw new Error("Campos obrigatórios: Nome e Login.");
    }

    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: id }
    });

    if (!user) throw new Error("Usuário não encontrado.");

    const updateData: any = { ds_login, st_ativo };
    
    if (ds_senha_raw) {
      updateData.ds_senha = crypto.createHash("md5").update(ds_senha_raw).digest("hex");
    }

    const data = await prisma.$transaction(async (tx) => {
      await tx.tb_pessoa.update({
        where: { co_seq_pessoa: user.co_pessoa },
        data: {
          no_pessoa,
          nu_cpf,
          ds_email
        }
      });

      const updatedUser = await tx.tb_usuario.update({
        where: { co_seq_usuario: id },
        data: updateData
      });

      // Se houver empresas selecionadas para vincular
      const empresasStr = formData.get("empresas") as string;
      if (empresasStr !== null) {
        const empresasIds = empresasStr ? empresasStr.split(',').map(Number) : [];
        
        // Remove existing links
        await tx.rl_usuario_pessoa_juridica.deleteMany({
          where: { co_usuario: id }
        });

        // Add new links
        if (empresasIds.length > 0) {
          await tx.rl_usuario_pessoa_juridica.createMany({
            data: empresasIds.map(eid => ({
              co_usuario: id,
              co_pessoa_juridica: eid
            }))
          });
        }
      }

      return updatedUser;
    });

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteUsuario(id: number) {
  try {
    await requireAccess();
    
    await prisma.$transaction(async (tx) => {
      const user = await tx.tb_usuario.findUnique({ where: { co_seq_usuario: id } });
      if (!user) throw new Error("Usuário não encontrado.");

      await tx.rl_usuario_pessoa_juridica.deleteMany({ where: { co_usuario: id } });
      
      await tx.tb_usuario.delete({ where: { co_seq_usuario: id } });
      
      // We don't necessarily delete the pessoa to avoid breaking references elsewhere.
    });

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

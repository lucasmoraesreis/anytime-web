'use server'

import prisma from '@/lib/prisma'
import { createSession } from '@/lib/session'
import { serializePrisma } from '@/lib/serialize'
import { revalidatePath } from 'next/cache'
import { ensureAuthenticated } from '@/lib/auth-guards'

/**
 * Fetch all personal data of the logged-in user:
 *   tb_pessoa (name, CPF, email)
 *   tb_telefone (phones with types)
 *   tb_funcionario (employee info, type)
 *   tb_usuario (login, status)
 *   rl_usuario_pessoa_juridica → tb_pessoa_juridica (linked companies)
 */
export async function getMyData() {
  const session = await ensureAuthenticated();
  const pessoaId = session.userParams.pessoaId as number

  try {
    const pessoa = await prisma.tb_pessoa.findUnique({
      where: { co_seq_pessoa: pessoaId },
      include: {
        telefones: {
          include: { tipo: true },
          orderBy: { co_seq_telefone: 'asc' },
        },
        funcionarios: {
          include: { tipo: true },
        },
        usuarios: {
          include: {
            empresas: {
              include: { pessoa_juridica: true },
            },
          },
        },
      },
    })

    if (!pessoa) {
      return { success: false, error: 'Pessoa não encontrada no banco de dados.' }
    }

    const data = {
      success: true,
      data: {
        co_seq_pessoa: pessoa.co_seq_pessoa,
        no_pessoa: pessoa.no_pessoa,
        nu_cpf: pessoa.nu_cpf,
        ds_email: pessoa.ds_email,
        dt_cadastro: pessoa.dt_cadastro?.toISOString() ?? null,
        telefones: pessoa.telefones.map(t => ({
          co_seq_telefone: t.co_seq_telefone,
          nu_ddd: t.nu_ddd,
          nu_telefone: t.nu_telefone,
          tipo: t.tipo?.ds_tipo_telefone ?? 'N/I',
        })),
        funcionario: pessoa.funcionarios?.[0] ? {
          co_seq_funcionario: pessoa.funcionarios[0].co_seq_funcionario,
          tp_funcionario: pessoa.funcionarios[0].tp_funcionario,
          nu_salario_base: pessoa.funcionarios[0].nu_salario_base?.toString() ?? null,
          st_ativo: pessoa.funcionarios[0].st_ativo,
          tipo: pessoa.funcionarios[0].tipo?.ds_tipo_funcionario ?? null,
        } : null,
        usuario: pessoa.usuarios?.[0] ? {
          co_seq_usuario: pessoa.usuarios[0].co_seq_usuario,
          ds_login: pessoa.usuarios[0].ds_login,
          st_ativo: pessoa.usuarios[0].st_ativo,
          ds_tema: pessoa.usuarios[0].ds_tema,
          ds_cor: pessoa.usuarios[0].ds_cor,
          empresas: pessoa.usuarios[0].empresas?.map(e => ({
            co_seq_pessoa_juridica: e.pessoa_juridica.co_seq_pessoa_juridica,
            no_razao_social: e.pessoa_juridica.no_razao_social,
            no_fantasia: e.pessoa_juridica.no_fantasia,
            nu_cnpj: e.pessoa_juridica.nu_cnpj,
          })) ?? [],
        } : null,
        sessionRole: session.userParams.role,
        sessionIsAdmin: session.userParams.isAdmin,
      },
    };

    return serializePrisma(data);
  } catch (e: any) {
    console.error('getMyData error:', e)
    return { success: false, error: e.message }
  }
}

/**
 * Update the logged-in user's personal data (name, CPF, email)
 */
export async function updateMyData(formData: FormData) {
  const session = await ensureAuthenticated();
  const pessoaId = session.userParams.pessoaId as number

  try {
    const data = await prisma.tb_pessoa.update({
      where: { co_seq_pessoa: pessoaId },
      data: {
        no_pessoa: formData.get('no_pessoa') as string,
        nu_cpf: (formData.get('nu_cpf') as string) || null,
        ds_email: (formData.get('ds_email') as string) || null,
      },
    })
    return { success: true, data }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Add a phone number for the logged-in user
 */
export async function addMyPhone(formData: FormData) {
  const session = await ensureAuthenticated();
  const pessoaId = session.userParams.pessoaId as number

  try {
    const data = await prisma.tb_telefone.create({
      data: {
        co_tipo_telefone: parseInt(formData.get('co_tipo_telefone') as string),
        co_pessoa: pessoaId,
        nu_ddd: (formData.get('nu_ddd') as string) || null,
        nu_telefone: formData.get('nu_telefone') as string,
      },
    })
    return { success: true, data }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Delete a phone belonging to the logged-in user
 */
export async function deleteMyPhone(phoneId: number) {
  const session = await ensureAuthenticated();
  const pessoaId = session.userParams.pessoaId as number

  try {
    // Verify ownership before deleting
    const phone = await prisma.tb_telefone.findFirst({
      where: { co_seq_telefone: phoneId, co_pessoa: pessoaId },
    })
    if (!phone) {
      return { success: false, error: 'Telefone não encontrado ou não pertence a este usuário.' }
    }

    await prisma.tb_telefone.delete({ where: { co_seq_telefone: phoneId } })
    return { success: true }
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

/**
 * Update the logged-in user's theme preferences
 */
export async function updateMyTheme(tema: string, cor: string) {
  const session = await ensureAuthenticated();
  const userId = session.userParams.id as number

  try {
    await prisma.tb_usuario.update({
      where: { co_seq_usuario: userId },
      data: {
        ds_tema: tema,
        ds_cor: cor,
      },
    })
    
    // Update the session JWT
    await createSession({
      ...session.userParams,
      tema,
      cor
    });
    
    // Revalidate the entire app to pick up the new layout props
    revalidatePath('/', 'layout');
    
    return { success: true }
  } catch (e: any) {
    console.error('updateMyTheme error:', e);
    return { success: false, error: e.message }
  }
}

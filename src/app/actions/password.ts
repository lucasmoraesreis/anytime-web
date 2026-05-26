'use server'

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import crypto from 'crypto'
import { ensureAuthenticated } from "@/lib/auth-guards";

/**
 * Change the logged-in user's password.
 * Validates the old password (MD5) before updating.
 */
export async function changePassword(formData: FormData) {
  const session = await ensureAuthenticated();
  const userId = session.userParams.id as number
  const senhaAntiga = formData.get('senha_antiga') as string
  const senhaNova = formData.get('senha_nova') as string

  if (!senhaAntiga || !senhaNova) {
    return { success: false, error: 'Preencha todos os campos.' }
  }

  if (senhaNova.length < 5) {
    return { success: false, error: 'A nova senha deve ter no mínimo 5 caracteres.' }
  }

  try {
    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: userId },
    })

    if (!user) {
      return { success: false, error: 'Usuário não encontrado.' }
    }

    // Validate old password with MD5 hash
    const oldHash = crypto.createHash('md5').update(senhaAntiga).digest('hex')
    if (user.ds_senha !== oldHash) {
      return { success: false, error: 'Senha antiga incorreta.' }
    }

    // Hash and save the new password
    const newHash = crypto.createHash('md5').update(senhaNova).digest('hex')
    await prisma.tb_usuario.update({
      where: { co_seq_usuario: userId },
      data: { ds_senha: newHash },
    })

    return serializePrisma({ success: true })
  } catch (e: any) {
    console.error('changePassword error:', e)
    return { success: false, error: e.message }
  }
}

/**
 * Get the login name of the current user (for read-only display)
 */
export async function getMyLogin() {
  const session = await ensureAuthenticated();

  try {
    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: session.userParams.id as number },
      select: { ds_login: true },
    })

    return serializePrisma({ success: true, login: user?.ds_login ?? '' })
  } catch (e: any) {
    return { success: false, error: e.message }
  }
}

'use server'

import prisma from '@/lib/prisma'
import { createSession, destroySession } from '@/lib/session'
import crypto from 'crypto';

export async function signIn(formData: FormData) {
  const ds_login = formData.get('ds_login') as string;
  const raw_senha = formData.get('ds_senha') as string;

  if (!ds_login || !raw_senha) {
    return { error: 'Usuário e senha são obrigatórios.' };
  }

  const legacyHash = crypto.createHash('md5').update(raw_senha).digest('hex');

  let user;

  try {
    user = await prisma.tb_usuario.findUnique({
      where: { ds_login },
      include: {
        empresas: true,
        pessoa: {
          include: { funcionarios: true }
        }
      }
    });
  } catch (error) {
    console.error("Erro Prisma Connection:", error);
    return { error: "Erro crítico no banco SQLite. O banco dev.db está inacessível ou corrompido." };
  }

  if (!user) {
    return { error: 'Credenciais inválidas' };
  }

  if (user.st_ativo !== 'S') {
    return { error: 'Usuário Inativo no sistema.' };
  }

  if (user.ds_senha !== legacyHash) {
    return { error: 'Credenciais inválidas' };
  }

  try {
    let role = 'CLIENT';
    let isAdmin = false;
    let techId = null;
    const companyIds = user.empresas.map(e => e.co_pessoa_juridica);

    if (user.pessoa?.funcionarios && user.pessoa.funcionarios.length > 0) {
      const func = user.pessoa.funcionarios[0];
      techId = func.co_seq_funcionario;
      isAdmin = (func.co_tipo_funcionario === 1 || func.tp_funcionario === 'A' || func.tp_funcionario === 'ADMIN');
      role = isAdmin ? 'ADMIN' : 'TECHNICIAN';
    }

    if (!isAdmin && role === 'CLIENT' && companyIds.length === 0) {
      return { error: 'Usuário sem permissões válidas ou vínculo empresarial.' };
    }

    await createSession({
      id: user.co_seq_usuario,
      nome: user.ds_login,
      pessoaId: user.co_pessoa,
      role: role,
      isAdmin: isAdmin,
      techId: techId,
      companyIds: companyIds,
      tema: user.ds_tema,
      cor: user.ds_cor
    });

    return { success: true };
  } catch (error) {
    console.error("Authentication Error:", error);
    return { error: 'Falha interna na geração da sessão.' };
  }
}

export async function signOut() {
  await destroySession();
}

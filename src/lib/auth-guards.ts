import { getSession } from "./session";

/**
 * Checks if the user is authenticated.
 * Throws an error if not.
 */
export async function ensureAuthenticated() {
  const session = await getSession();
  if (!session || !session.userParams) {
    throw new Error("Não autorizado. Por favor, faça login novamente.");
  }
  return session;
}

/**
 * Checks if the user is an Administrator.
 * Throws an error if not.
 */
export async function ensureAdmin() {
  const session = await ensureAuthenticated();
  if (!session.userParams.isAdmin) {
    throw new Error("Acesso negado. Esta ação requer privilégios de Administrador.");
  }
  return session;
}

/**
 * Checks if the user is either an Admin or a specific technician.
 */
export async function ensureAdminOrSelf(techId: number) {
  const session = await ensureAuthenticated();
  if (session.userParams.isAdmin) return session;
  if (session.userParams.techId === techId) return session;
  
  throw new Error("Acesso negado. Você não tem permissão para modificar este registro.");
}

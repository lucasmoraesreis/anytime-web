'use server';

import prisma from "@/lib/prisma";
import { serializePrisma } from "@/lib/serialize";
import { ensureAdmin } from "@/lib/auth-guards";

/**
 * @fileOverview SERVER ACTIONS ATIVADAS - ARQUITETURA PRISMA.
 */

export async function testDatabaseConnection() {
  try {
    await ensureAdmin();
    await prisma.$queryRaw`SELECT 1`;
    return { success: true, message: "Conexão SQLite estabelecida com sucesso." };
  } catch (error) {
    return { success: false, message: "Erro ao conectar ao banco de dados." };
  }
}

export async function getDashboardStats() {
  return { openCount: 0, totalToday: 0 };
}

export async function getOpenServiceOrders() {
  return [];
}

export async function getClosedServiceOrders() {
  return [];
}

export async function getClients() {
  return [];
}

export async function getEmployees() {
  return [];
}

export async function getServiceOrderById(id: number) {
  return null;
}

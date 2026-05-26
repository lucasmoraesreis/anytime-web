import { PrismaClient } from '@prisma/client';

/**
 * @fileOverview PRISMA SINGLETON PATTERN - V.SAFE 2026
 * Garante uma única instância do Prisma Client para o schema dbmanatus.
 */

const prismaClientSingleton = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== 'production') globalThis.prisma = prisma;

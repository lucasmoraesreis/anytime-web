/**
 * @fileOverview Utilitários para serialização de dados do Prisma.
 * Resolve o erro: "Only plain objects can be passed to Client Components..."
 * Convertendo Decimal.js (Prisma) em number/string e garantindo que Dates sejam serializáveis.
 */

export function serializePrisma<T>(data: T): T {
  if (data === null || data === undefined) return data;

  // Se for array, processa cada item
  if (Array.isArray(data)) {
    return data.map(item => serializePrisma(item)) as unknown as T;
  }

  // Se for um objeto com a estrutura de Decimal (d, s, e) ou constructor Decimal
  // Prismaski Decimal (decimal.js) tem as propriedades: d (digits), s (sign), e (exponent)
  if (
    typeof data === 'object' &&
    data !== null &&
    (
      (data as any).constructor?.name === 'Decimal' ||
      ('d' in data && 's' in data && 'e' in data && typeof (data as any).toFixed === 'function')
    )
  ) {
    return (data as any).toNumber() as unknown as T;
  }

  // Se for Date, converte para string
  if (data instanceof Date) {
    return data.toISOString() as unknown as T;
  }

  // Se for um objeto comum, processa recursivamente
  if (typeof data === 'object' && data !== null) {
    const serialized: any = {};
    for (const key in data) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        serialized[key] = serializePrisma((data as any)[key]);
      }
    }
    return serialized as T;
  }

  return data;
}

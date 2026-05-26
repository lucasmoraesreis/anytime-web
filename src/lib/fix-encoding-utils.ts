/**
 * Utility to fix common encoding/character issues in the Anytime system.
 * Targets Latin1 to UTF-8 mangling and stripping.
 */

export function fixMangledText(text: string | null | undefined): string {
  if (!text) return text || '';

  // 1. Common patterns where characters were likely stripped (heuristic)
  // These are common words identified by the user
  const patterns: [RegExp, string][] = [
    [/criao/gi, 'criação'],
    [/usurio/gi, 'usuário'],
    [/mquina/gi, 'máquina'],
    [/configurao/gi, 'configuração'],
    [/Tecnologia/gi, 'Tecnologia'], // Normally fine, but check
    [/instalao/gi, 'instalação'],
    [/manuteno/gi, 'manutenção'],
    [/atualizao/gi, 'atualização'],
    [/vizinhança/gi, 'vizinhança'],
    [/endereo/gi, 'endereço'],
    [/relatrio/gi, 'relatório'],
    [/ateno/gi, 'atenção'],
    [/resoluo/gi, 'resolução'],
    [/execuo/gi, 'execução'],
    [/est /g, 'está '],
    [/esto /g, 'estão '],
    [/ n o /g, ' não '],
    [/voc /gi, 'você '],
    [/at /gi, 'até '],
  ];

  let fixed = text;

  // 2. Fix broken symbols if they exist (sometimes ?? or )
  // This happens if the text was partially converted or replaced with placeholders
  fixed = fixed.replace(/\uFFFD/g, ''); // Remove the replacement character if it's there but empty
  
  // 3. Apply heuristic patterns
  for (const [pattern, replacement] of patterns) {
    fixed = fixed.replace(pattern, replacement);
  }

  return fixed;
}

/**
 * Specifically for the sync process: ensures strings are cleaned
 */
export function cleanSyncString(str: any): string {
  if (typeof str !== 'string') return '';
  
  // Basic cleanup and then repair
  let result = str.trim();
  
  // If the string contains the replacement character, it's a sign of bad encoding
  if (result.includes('\uFFFD')) {
     // This is harder to fix without raw bytes, but we try our patterns
     result = fixMangledText(result);
  } else {
     // Even without symbols, check for stripped patterns (like "criao")
     result = fixMangledText(result);
  }

  return result;
}

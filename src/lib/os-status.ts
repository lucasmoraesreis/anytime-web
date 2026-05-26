/**
 * OS Status Color Utility
 * Extracted from legacy PHP: frmExcluirOS.php / frmAcompanhamento.php
 *
 * Legacy Color Map:
 *   #dbffd1 (light green)  → Resolvido (S)
 *   #FF6C6C (red)          → Aberto (N)
 *   #DFDA0B (yellow)       → Em Análise / Espera (E)
 */

export type OsStatus = 'S' | 'N' | 'E' | string;

interface StatusStyle {
  label: string;
  badge: string;      // Tailwind classes for badge
  row: string;        // Tailwind classes for row highlight
  dot: string;        // Tailwind classes for status dot
}

export function getOsStatusStyle(status: OsStatus): StatusStyle {
  switch (status) {
    case 'S':
      return {
        label: 'CONCLUÍDA',
        badge: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
        row: 'border-l-4 border-l-emerald-500/60',
        dot: 'bg-emerald-400',
      };
    case 'N':
      return {
        label: 'ABERTA',
        badge: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
        row: 'border-l-4 border-l-rose-500/60',
        dot: 'bg-rose-400 animate-pulse',
      };
    case 'E':
      return {
        label: 'EM ANÁLISE',
        badge: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
        row: 'border-l-4 border-l-amber-500/60',
        dot: 'bg-amber-400',
      };
    default:
      return {
        label: status?.toUpperCase() || 'INDEFINIDO',
        badge: 'text-slate-400 border-slate-500/30 bg-slate-500/10',
        row: 'border-l-4 border-l-slate-500/30',
        dot: 'bg-slate-400',
      };
  }
}

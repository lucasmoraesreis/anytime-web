/**
 * @fileOverview Utilitários para conversão e manipulação de cores.
 */

export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  hex = hex.replace(/^#/, '');
  let r = parseInt(hex.substring(0, 2), 16) / 255;
  let g = parseInt(hex.substring(2, 4), 16) / 255;
  let b = parseInt(hex.substring(4, 6), 16) / 255;

  let max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return { 
    h: Math.round(h * 360), 
    s: Math.round(s * 100), 
    l: Math.round(l * 100) 
  };
}

const COLOR_MAP: Record<string, string> = {
  indigo: '#6366f1',
  emerald: '#10b981',
  rose: '#f43f5e',
  amber: '#f59e0b',
  blue: '#3b82f6',
  purple: '#a855f7'
};

export function applyThemeColor(colorInput: string, isDark: boolean) {
  // Translate named colors mapping, or default to the input passing it down
  let hex = COLOR_MAP[colorInput?.toLowerCase()] || colorInput || '#6366f1';
  
  // If it's still not a hex, fallback to indigo
  if (!hex.startsWith('#') && !/^[0-9A-F]{6}$/i.test(hex)) {
    hex = '#6366f1';
  }

  const hsl = hexToHsl(hex);
  
  // Ajuste de contraste automático conforme o tema
  // Light Mode precisa de cores mais escuras/profundas
  // Dark Mode precisa de cores mais vibrantes/neon
  const adjustedL = isDark 
    ? Math.max(hsl.l, 50) // No escuro, garante pelo menos 50% de luz para brilho neon
    : Math.min(hsl.l, 35); // No claro, limita a luz para 35% para garantir contraste (Slate-900 text)

  const hslString = `${hsl.h} ${hsl.s}% ${adjustedL}%`;
  document.documentElement.style.setProperty('--primary', hslString);
  document.documentElement.style.setProperty('--ring', hslString);
  document.documentElement.style.setProperty('--accent', hslString);
}

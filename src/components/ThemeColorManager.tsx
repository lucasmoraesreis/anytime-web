'use client';

import { useEffect } from 'react';
import { useTheme } from 'next-themes';
import { applyThemeColor } from '@/lib/color-utils';

/**
 * @fileOverview Gerencia a sincronização da cor do tema via localStorage e o DOM.
 * Migrado de Firestore para funcionamento 100% local.
 */
export function ThemeColorManager({ serverTheme, serverColor }: { serverTheme?: string, serverColor?: string }) {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    // If the server tells us what the theme is (authenticated user)
    // and it's different from the current NextTheme context, override it.
    if (serverTheme && serverTheme !== theme) {
      setTheme(serverTheme);
    }
  }, [serverTheme, theme, setTheme]);

  useEffect(() => {
    // If serverColor is provided, use it, otherwise fall back to localStorage
    const colorToApply = serverColor || localStorage.getItem('anytime-theme-color') || 'indigo';
    
    if (serverColor) {
      // Save it locally so if they logout, they might keep it or know their last pref
      localStorage.setItem('anytime-theme-color', serverColor);
    }
    
    applyThemeColor(colorToApply, theme === 'dark');
  }, [theme, serverColor]);

  return null;
}



'use client';

import { useState, useEffect } from 'react';

import { Settings, Check, Save, RotateCcw } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { applyThemeColor } from '@/lib/color-utils';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

/**
 * @fileOverview Componente de personalização de cores. 
 * Garantido fluxo normal de documento (sem absolute/fixed no trigger).
 */
export function ThemeCustomizer() {
  const { theme } = useTheme();
  const [selectedColor, setSelectedColor] = useState('#10b981');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('anytime-theme-color');
    if (saved) {
      setSelectedColor(saved);
      applyThemeColor(saved, theme === 'dark');
    }
  }, [theme]);

  const handleColorChange = (hex: string) => {
    setSelectedColor(hex);
    applyThemeColor(hex, theme === 'dark');
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem('anytime-theme-color', selectedColor);
    } catch (error) {
      console.error('Erro ao salvar tema:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    const defaultColor = '#10b981';
    handleColorChange(defaultColor);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button 
          className="inline-flex items-center justify-center p-2.5 text-foreground hover:text-primary transition-all bg-foreground/[0.05] rounded-xl border border-border shadow-sm focus:outline-none"
          title="Personalizar Tema"
        >
          <Settings size={20} className={cn(isSaving && "animate-spin")} />
        </button>
      </PopoverTrigger>
      <PopoverContent 
        className="glass-modal w-80 p-6 border-primary/20 shadow-2xl z-[100]" 
        side="bottom" 
        align="end"
        sideOffset={10}
      >
        <div className="space-y-6">
          <div className="space-y-1">
            <h4 className="text-[11px] font-black text-primary uppercase tracking-[0.4em]">Personalização</h4>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Cores do Sistema 2026</p>
          </div>

          <div className="space-y-3">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Presets Calibrados</label>
            <div className="grid grid-cols-5 gap-3">
              {['#10b981', '#06b6d4', '#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f97316', '#eab308', '#14b8a6', '#94a3b8'].map((hex) => (
                <button
                  key={hex}
                  onClick={() => handleColorChange(hex)}
                  className="w-10 h-10 rounded-full flex items-center justify-center transition-all border-2 border-transparent hover:border-white/50"
                  style={{ backgroundColor: hex }}
                >
                  {selectedColor === hex && (
                    <Check size={16} className="text-white drop-shadow-md" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[9px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">Seletor Arco-Íris</label>
            <div className="flex items-center gap-4">
              <input
                type="color"
                value={selectedColor}
                onChange={(e) => handleColorChange(e.target.value)}
                className="w-full h-12 bg-white/5 border border-white/10 rounded-xl cursor-pointer p-1"
              />
              <button 
                onClick={handleReset}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/10 text-slate-500"
                title="Resetar Padrão"
              >
                <RotateCcw size={18} />
              </button>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="modern-btn-primary w-full h-12 text-[10px]"
          >
            {isSaving ? <Save className="animate-pulse" size={16} /> : <Save size={16} />}
            Salvar Preferências
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

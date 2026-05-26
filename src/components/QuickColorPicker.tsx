'use client';

import { useState, useTransition, useRef, useEffect } from "react";
import { Loader2, Palette, Check, ChevronDown, ChevronUp, Pipette, Moon, Sun, AlertCircle } from "lucide-react";
import { updateMyTheme } from "@/app/actions/mydata";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { applyThemeColor } from "@/lib/color-utils";
import { useToast } from "@/hooks/use-toast";

export function QuickColorPicker({ initialTheme, initialColor }: { initialTheme?: string, initialColor?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const { theme, setTheme } = useTheme();
  
  const [isOpen, setIsOpen] = useState(false);
  const [tempColor, setTempColor] = useState<string | null>(initialColor || null);
  const [tempTheme, setTempTheme] = useState<string | null>(initialTheme || null);
  const colorInputRef = useRef<HTMLInputElement>(null);

  // Sync internal state when props change or menu opens
  useEffect(() => {
    if (isOpen) {
      if (!tempTheme) setTempTheme(initialTheme || theme || 'dark');
      if (!tempColor) setTempColor(initialColor || 'indigo');
    }
  }, [isOpen, initialTheme, initialColor, theme]);

  const colorOptions = [
    { label: "Indigo", value: "indigo", bg: "bg-indigo-500", hex: "#6366f1" },
    { label: "Emerald", value: "emerald", bg: "bg-emerald-500", hex: "#10b981" },
    { label: "Rose", value: "rose", bg: "bg-rose-500", hex: "#f43f5e" },
    { label: "Amber", value: "amber", bg: "bg-amber-500", hex: "#f59e0b" },
    { label: "Blue", value: "blue", bg: "bg-blue-500", hex: "#3b82f6" },
    { label: "Purple", value: "purple", bg: "bg-purple-500", hex: "#a855f7" },
  ];

  const handleConfirmSave = () => {
    const finalColor = tempColor || initialColor || 'indigo'; 
    const finalTheme = tempTheme || theme || 'dark';

    startTransition(async () => {
      try {
        const result = await updateMyTheme(finalTheme, finalColor);
        
        if (result.success) {
          // Immediate apply
          setTheme(finalTheme);
          applyThemeColor(finalColor, finalTheme === 'dark');
          
          toast({
            title: "Preferências Salvas",
            description: "O layout foi atualizado com sucesso.",
          });
          
          setIsOpen(false);
          router.refresh();
        } else {
          toast({
            title: "Erro ao Salvar",
            description: result.error || "Ocorreu um erro inesperado.",
            variant: "destructive"
          });
        }
      } catch (err) {
        toast({
          title: "Falha na Transmissão",
          description: "Não foi possível conectar ao servidor.",
          variant: "destructive"
        });
      }
    });
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-5 py-3 bg-neutral-800/80 border border-white/10 rounded-2xl backdrop-blur-md shadow-lg transition-all hover:bg-neutral-700 active:scale-95 group z-20"
      >
        <Palette className="w-4 h-4 text-primary" />
        <span className="text-[11px] font-black uppercase tracking-widest text-white">Personalizar</span>
        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {/* Expanded Personalization Panel */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-3 p-6 bg-neutral-900 border border-white/10 rounded-[40px] shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-300 min-w-[360px] backdrop-blur-3xl">
          <div className="space-y-8">
            
            {/* 1. Mode Toggle */}
            <div className="space-y-4">
              <p className="text-[11px] font-black uppercase tracking-[0.3em] text-neutral-500 flex items-center gap-2">
                <Sun size={12} /> MODO DE EXIBIÇÃO
              </p>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setTempTheme('light')}
                  className={`flex items-center justify-center gap-2 py-4 rounded-[20px] transition-all border-2 ${tempTheme === 'light' ? 'bg-white text-black border-white shadow-xl scale-105' : 'bg-neutral-800/50 text-neutral-400 border-transparent hover:bg-neutral-800'}`}
                >
                  <Sun size={16} strokeWidth={3} />
                  <span className="text-[11px] font-black uppercase tracking-widest">CLARO</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTempTheme('dark')}
                  className={`flex items-center justify-center gap-2 py-4 rounded-[20px] transition-all border-2 ${tempTheme === 'dark' ? 'bg-indigo-600 text-white border-indigo-500/50 shadow-xl scale-105' : 'bg-neutral-800/50 text-neutral-400 border-transparent hover:bg-neutral-800'}`}
                >
                  <Moon size={16} strokeWidth={3} />
                  <span className="text-[11px] font-black uppercase tracking-widest">ESCURO</span>
                </button>
              </div>
            </div>

            {/* 2. Color Palette */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-black uppercase tracking-[0.3em] text-neutral-500">COR DE DESTAQUE</p>
                {tempColor?.startsWith('#') && <span className="text-[10px] font-mono text-primary font-bold bg-primary/10 px-2 py-1 rounded-lg border border-primary/20">{tempColor.toUpperCase()}</span>}
              </div>
              
              <div className="grid grid-cols-4 gap-3">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setTempColor(color.value)}
                    className={`relative h-12 rounded-[20px] transition-all hover:scale-110 active:scale-90 shadow-md ${color.bg} border-4 ${tempColor === color.value ? 'border-white shadow-[0_0_20px_rgba(255,255,255,0.3)]' : 'border-transparent'}`}
                  >
                    {tempColor === color.value && <Check className="w-5 h-5 text-white absolute inset-0 m-auto" strokeWidth={5} />}
                  </button>
                ))}
                
                <button
                  type="button"
                  onClick={() => colorInputRef.current?.click()}
                  className={`relative h-12 rounded-[20px] transition-all hover:scale-110 active:scale-90 shadow-md bg-gradient-to-br from-red-500 via-yellow-500 via-green-500 to-indigo-600 border-4 ${tempColor?.startsWith('#') ? 'border-white shadow-[0_0_20px_rgba(255,255,255,0.3)]' : 'border-transparent'}`}
                >
                  <Pipette className="w-5 h-5 text-white absolute inset-0 m-auto drop-shadow-md" strokeWidth={4} />
                  <input ref={colorInputRef} type="color" className="absolute opacity-0 pointer-events-none" onChange={(e) => setTempColor(e.target.value)} />
                </button>
              </div>
            </div>

            {/* 3. Actions */}
            <div className="pt-6 border-t border-white/5 flex gap-4">
              <button
                type="button"
                onClick={() => { setIsOpen(false); setTempColor(initialColor || 'indigo'); setTempTheme(initialTheme || 'dark'); }}
                className="flex-1 py-4 text-[11px] font-black uppercase tracking-widest text-neutral-500 hover:text-white transition-colors"
              >
                CANCELAR
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                disabled={isPending}
                className="flex-[1.5] py-4 bg-primary text-primary-foreground rounded-[24px] text-[11px] font-black uppercase tracking-widest transition-all disabled:opacity-30 disabled:cursor-wait flex items-center justify-center gap-3 shadow-[0_10px_30px_rgba(var(--primary-rgb),0.3)] hover:scale-[1.02] active:scale-[0.98]"
              >
                {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>APLICAR CONFIGURAÇÕES OK</span>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

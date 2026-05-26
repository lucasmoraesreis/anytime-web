"use client";

import { useUser } from "@/firebase";
import { Sun, Moon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { ThemeCustomizer } from "./ThemeCustomizer";

export function ModernHeader() {
  const { user } = useUser();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="h-24 px-6 md:px-10 flex items-center sticky top-0 z-30 bg-transparent">
      {/* Branding - Lado Esquerdo (Restored to Original Layout) */}
      <div className="flex items-center gap-3 flex-shrink-0 ml-16 md:ml-0">
        <h1 className="text-2xl md:text-3xl font-black italic tracking-tighter text-foreground leading-none text-3d">
          Anytime <span className="hidden sm:inline text-[14px] text-primary not-italic tracking-[0.2em] uppercase ml-1">Soluções</span>
        </h1>
      </div>

      {/* Lado Direito */}
      <div className="flex items-center justify-end gap-3 md:gap-6 ml-auto flex-shrink-0">
        
        <div className="flex items-center gap-2">
          {mounted && (
            <>
              <ThemeCustomizer />
              <button 
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="inline-flex items-center justify-center p-2 md:p-2.5 text-foreground hover:text-primary transition-all bg-foreground/[0.05] rounded-xl border border-border shadow-sm focus:outline-none"
                title="Alternar Tema"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </>
          )}
        </div>

        <div className="h-6 w-px bg-slate-300 dark:bg-slate-700 hidden sm:block"></div>

        <div className="flex items-center gap-3">
          <div className="p-0.5 md:p-1 bg-gradient-to-tr from-primary/50 to-transparent rounded-2xl flex-shrink-0">
            <Avatar className="h-9 w-9 md:h-11 md:w-11 border-2 border-background rounded-[12px] md:rounded-[14px]">
              <AvatarFallback className="bg-primary text-primary-foreground font-black text-[10px] md:text-xs uppercase">
                {user?.displayName?.substring(0, 2) || "LU"}
              </AvatarFallback>
            </Avatar>
          </div>

          <div className="text-left hidden lg:block">
            <p className="text-sm text-foreground font-black uppercase tracking-tight text-3d leading-none">
              {user?.displayName || "Lucas Reis Moraes"}
            </p>
            <p className="text-[10px] text-primary font-black uppercase tracking-[0.2em] leading-none mt-1.5">
              Administrador
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
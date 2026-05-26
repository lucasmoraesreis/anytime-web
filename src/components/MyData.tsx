
'use client';

import { useState, useEffect } from 'react';
import { useUser } from "@/firebase";
import { Loader2, User, Mail, ShieldCheck, Clock } from "lucide-react";

export function MyData() {
  const { user, isUserLoading } = useUser();
  const [mounted, setMounted] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState('');

  useEffect(() => {
    setMounted(true);
    setCurrentDateTime(new Date().toLocaleString('pt-BR'));
  }, []);

  if (isUserLoading) {
    return (
      <div className="flex justify-center py-32">
        <Loader2 className="animate-spin text-emerald-500" size={40} />
      </div>
    );
  }

  return (
    <div className="p-10 space-y-12 animate-in fade-in slide-in-from-top-6 duration-1000">
      <div className="flex flex-col gap-2">
        <h2 className="text-4xl font-black text-white tracking-tighter uppercase text-3d">Meus Dados Cadastrais</h2>
        <p className="text-slate-500 text-sm font-bold uppercase tracking-widest">Informações de autenticação e privilégios.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="glass-panel p-10 rounded-[40px] space-y-8 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl" />
          <h3 className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.4em] border-b border-white/5 pb-4">Identidade Operacional</h3>
          <div className="space-y-8">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <User className="text-slate-400" size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-black text-slate-500 tracking-widest">Nome Completo</p>
                <p className="text-lg text-value-white text-3d">Lucas Reis Moraes</p>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <Mail className="text-slate-400" size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-black text-slate-500 tracking-widest">E-mail Corporativo</p>
                <p className="text-lg text-value-white text-3d">{user?.email || 'tecnico@anytime.com.br'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel p-10 rounded-[40px] space-y-8 relative overflow-hidden">
          <div className="absolute -left-10 -bottom-10 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl" />
          <h3 className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.4em] border-b border-white/5 pb-4">Nível de Acesso</h3>
          <div className="space-y-8">
            <div className="flex items-center gap-5">
              <div className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                <ShieldCheck className="text-emerald-500" size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-black text-slate-500 tracking-widest">Perfil Atual</p>
                <p className="text-lg text-value-neon uppercase">Administrador Master</p>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                <Clock className="text-slate-400" size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-[10px] uppercase font-black text-slate-500 tracking-widest">Sessão Iniciada em</p>
                <p className="text-lg text-value-white text-3d">
                  {mounted ? currentDateTime : 'Sincronizando...'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel p-8 rounded-3xl border border-emerald-500/20 bg-emerald-500/[0.02]">
        <p className="text-xs text-emerald-200/60 font-medium italic text-center">
          "Para alterações de dados sensíveis, procure a Central de Segurança Anytime."
        </p>
      </div>
    </div>
  );
}

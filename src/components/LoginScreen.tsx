'use client';

import { useState } from 'react';
import { Loader2, ShieldCheck, AlertCircle, Moon, Sun } from 'lucide-react';
import { signIn } from '@/app/actions/auth';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';

export function LoginScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const formData = new FormData(e.currentTarget);
      const res = await signIn(formData);
      
      if (res?.error) {
        setError(res.error);
        setIsLoading(false);
        return;
      }
      
      router.push('/');
    } catch (err: any) {
      setError(err?.message || 'Falha ao autenticar.');
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center p-6 bg-[#080a0c] overflow-hidden">
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-emerald-500/5 rounded-full blur-[160px] animate-pulse" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[120px] animate-pulse delay-700" />
      
      <button 
        type="button"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="absolute top-6 right-6 z-50 p-3 rounded-full bg-neutral-900/40 border border-neutral-700/50 text-neutral-300 hover:text-white hover:bg-neutral-800 transition-all backdrop-blur-md"
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="relative glass-panel w-full max-w-[480px] rounded-[48px] p-12 space-y-10 z-10 overflow-hidden bg-white/5 dark:bg-[#121214]/80">
        <div className="text-center">
          <div className="relative w-full aspect-[4/1] rounded-2xl overflow-hidden">
            <img 
              src="/logo.png" 
              alt="Anytime Logo" 
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold uppercase tracking-widest p-4 rounded-2xl flex items-center gap-3">
            <AlertCircle size={16} />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-8">
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Identificador Único</label>
              <input 
                name="ds_login"
                type="text" 
                placeholder=""
                className="modern-input w-full"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4">Chave de Acesso</label>
              <input 
                name="ds_senha"
                type="password" 
                placeholder="••••••••"
                className="modern-input w-full"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="modern-btn-primary w-full h-16 text-xs"
            disabled={isLoading}
          >
            {isLoading ? <Loader2 className="animate-spin" /> : <ShieldCheck size={22} />}
            Autenticar no Sistema
          </button>
        </form>
      </div>
    </div>
  );
}
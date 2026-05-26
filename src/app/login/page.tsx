'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, ShieldCheck, AlertCircle, Moon, Sun } from 'lucide-react';
import { signIn } from '@/app/actions/auth';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { AnytimeLogo } from '@/components/AnytimeLogo';
import { useTheme } from 'next-themes';
import Link from 'next/link';


const loginSchema = z.object({
  ds_login: z.string().min(3, { message: "Identificador/Usuário deve ter pelo menos 3 caracteres" }),
  ds_senha: z.string().min(5, { message: "A senha deve conter no mínimo 5 caracteres" }),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [serverError, setServerError] = useState('');
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      ds_login: '',
      ds_senha: '',
    }
  });

  const onSubmit = async (data: LoginFormData) => {
    setServerError('');

    try {
      const formData = new FormData();
      formData.append('ds_login', data.ds_login);
      formData.append('ds_senha', data.ds_senha);
      
      const res = await signIn(formData);
      
      if (res?.error) {
        setServerError(res.error);
        toast({
          title: "Falha na Autenticação",
          description: res.error,
          variant: "destructive"
        });
        return;
      }
      
      toast({
        title: "Acesso Autorizado",
        description: "Redirecionando para a central de operações...",
      });
      // Set the strictly required local session flag
      sessionStorage.setItem('anytime_session_authenticated', 'true');
      router.push('/dashboard');
    } catch (err: any) {
      setServerError('Falha grave de conexão ao autenticar.');
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center p-6 bg-background overflow-hidden transition-colors duration-500">
      {/* Dynamic Visual Elements */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-[160px] animate-pulse" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-emerald-500/10 dark:bg-emerald-500/8 rounded-full blur-[120px] animate-pulse delay-700" />
      
      {/* Theme Toggle - Fixed for Hydration */}
      {mounted && (
        <button 
          type="button"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="absolute top-6 right-6 z-50 p-4 rounded-full bg-black/10 dark:bg-white/10 border border-black/10 dark:border-white/10 text-foreground hover:bg-black/20 dark:hover:bg-white/20 hover:scale-110 active:scale-95 transition-all shadow-xl backdrop-blur-md"
        >
          {theme === 'dark' ? <Sun size={24} className="text-amber-300" /> : <Moon size={24} className="text-blue-300" />}
        </button>
      )}

      {/* Decorative Grid Network Background */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none" />

      <div className="relative glass-panel w-full max-w-[480px] rounded-[48px] p-12 space-y-12 z-10 animate-in zoom-in-95 duration-700 fade-in shadow-[0_0_80px_rgba(16,185,129,0.08)] border border-emerald-500/10 bg-white/70 dark:bg-[#121214]/80 text-foreground">
        
        {/* Perfect SVG Logo - Guaranteed Transparency */}
        <div className="text-center pt-4">
          <AnytimeLogo className="w-64 mx-auto" />
        </div>

        {serverError && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold uppercase tracking-widest p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle size={16} className="shrink-0" />
            <p>{serverError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 pb-4">
          <div className="space-y-6">
            
            {/* Input Usuario */}
            <div className="space-y-2 relative group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4 group-focus-within:text-emerald-500 transition-colors">Identificador Único</label>
              <input 
                {...register('ds_login')}
                type="text" 
                placeholder=""
                className={`modern-input w-full ${errors.ds_login ? '!border-red-500/50 !ring-red-500/20 focus:!ring-red-500' : ''}`}
                autoComplete="username"
              />
              {errors.ds_login && (
                <p className="text-[10px] text-red-500 font-bold ml-4 mt-2 mb-0 uppercase tracking-widest animate-in fade-in flex items-center gap-1">
                 • {errors.ds_login.message}
                </p>
              )}
            </div>

            {/* Input Senha */}
            <div className="space-y-2 relative group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4 group-focus-within:text-emerald-500 transition-colors">Chave de Segurança</label>
              <input 
                {...register('ds_senha')}
                type="password" 
                placeholder="••••••••"
                className={`modern-input w-full ${errors.ds_senha ? '!border-red-500/50 !ring-red-500/20 focus:!ring-red-500' : ''}`}
                autoComplete="current-password"
              />
              {errors.ds_senha && (
                <p className="text-[10px] text-red-500 font-bold ml-4 mt-2 mb-0 uppercase tracking-widest animate-in fade-in flex items-center gap-1">
                 • {errors.ds_senha.message}
                </p>
              )}
            </div>

          </div>

          <button 
            type="submit" 
            className="modern-btn-primary w-full h-16 text-xs data-[loading=true]:opacity-80 data-[loading=true]:cursor-wait"
            disabled={isSubmitting}
            data-loading={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin text-[#080a0c]" size={22} />
            ) : (
              <ShieldCheck size={22} className="text-[#080a0c]" />
            )}
            {isSubmitting ? 'VALIDANDO CREDENCIAIS...' : 'AUTENTICAR NO SISTEMA'}
          </button>

          <div className="text-center pt-2">
            <Link
              href="/login/esqueceu-a-senha"
              className="text-[11px] font-semibold text-muted-foreground hover:text-emerald-500 transition-colors tracking-wide"
            >
              Esqueceu a senha?
            </Link>
          </div>

        </form>
      </div>
    </div>
  );
}

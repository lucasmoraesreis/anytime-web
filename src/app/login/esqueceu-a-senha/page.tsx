'use client';

import { useState, useTransition } from 'react';
import { AnytimeLogo } from '@/components/AnytimeLogo';
import { requestPasswordReset, resetPasswordWithCode } from '@/app/actions/password';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, Mail, KeyRound, Eye, EyeOff, 
  CheckCircle2, AlertCircle, Loader2, ShieldCheck
} from 'lucide-react';
import Link from 'next/link';

type Step = 'request' | 'verify' | 'success';

export default function EsqueceuSenhaPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [step, setStep] = useState<Step>('request');
  const [error, setError] = useState('');
  const [login, setLogin] = useState('');
  const [code, setCode] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [showPass, setShowPass] = useState(false);

  function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!login.trim()) {
      setError('Informe seu identificador de acesso.');
      return;
    }
    startTransition(async () => {
      const res = await requestPasswordReset(login.trim());
      if (res.success) {
        setStep('verify');
      } else {
        setError(res.error || 'Erro ao enviar o código.');
      }
    });
  }

  function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (novaSenha !== confirmarSenha) {
      setError('As senhas não coincidem.');
      return;
    }
    startTransition(async () => {
      const res = await resetPasswordWithCode(login, code, novaSenha);
      if (res.success) {
        setStep('success');
      } else {
        setError(res.error || 'Código inválido ou expirado.');
      }
    });
  }

  const passwordRules = [
    { label: 'Mínimo 8 caracteres', ok: novaSenha.length >= 8 },
    { label: 'Uma letra maiúscula', ok: /[A-Z]/.test(novaSenha) },
    { label: 'Um número', ok: /[0-9]/.test(novaSenha) },
  ];

  return (
    <div className="fixed inset-0 flex items-center justify-center p-6 bg-background overflow-hidden">
      <div className="absolute top-0 right-0 w-[700px] h-[700px] bg-emerald-500/8 rounded-full blur-[160px] animate-pulse" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-500/6 rounded-full blur-[120px] animate-pulse delay-700" />

      <div className="relative w-full max-w-[460px] rounded-[40px] p-10 space-y-8 z-10 animate-in zoom-in-95 duration-700 fade-in shadow-[0_0_80px_rgba(16,185,129,0.08)] border border-emerald-500/10 bg-white/70 dark:bg-[#121214]/80 text-foreground backdrop-blur-xl">
        
        <div className="text-center pt-2">
          <AnytimeLogo className="w-52 mx-auto" />
        </div>

        {/* Progress dots */}
        {step !== 'success' && (
          <div className="flex justify-center gap-2">
            {(['request', 'verify'] as Step[]).map((s, i) => (
              <div key={s} className={`h-1.5 rounded-full transition-all duration-500 ${
                step === s ? 'w-8 bg-emerald-500' : 
                i < (['request','verify'] as Step[]).indexOf(step) ? 'w-4 bg-emerald-500/50' : 'w-4 bg-neutral-300 dark:bg-neutral-700'
              }`} />
            ))}
          </div>
        )}

        {/* Error alert */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 text-xs font-bold uppercase tracking-widest p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
            <AlertCircle size={16} className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* STEP 1 — Request */}
        {step === 'request' && (
          <form onSubmit={handleRequest} className="space-y-6">
            <div className="space-y-1">
              <h1 className="text-xl font-black text-foreground">Recuperar Acesso</h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Informe seu identificador de acesso. Enviaremos um código de verificação para o e-mail cadastrado.
              </p>
            </div>

            <div className="space-y-2 relative group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4 group-focus-within:text-emerald-500 transition-colors">
                Identificador de Acesso
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={login}
                  onChange={e => setLogin(e.target.value)}
                  className="modern-input w-full pl-10"
                  placeholder="seu.login"
                  autoComplete="username"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="modern-btn-primary w-full h-14 text-xs"
            >
              {isPending ? <Loader2 className="animate-spin" size={20} /> : <Mail size={18} className="text-[#080a0c]" />}
              {isPending ? 'ENVIANDO CÓDIGO...' : 'ENVIAR CÓDIGO DE VERIFICAÇÃO'}
            </button>

            <Link
              href="/login"
              className="flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors font-semibold"
            >
              <ArrowLeft size={14} />
              Voltar ao login
            </Link>
          </form>
        )}

        {/* STEP 2 — Verify & Reset */}
        {step === 'verify' && (
          <form onSubmit={handleReset} className="space-y-6">
            <div className="space-y-1">
              <h1 className="text-xl font-black text-foreground">Verificar e Redefinir</h1>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Insira o código de 6 dígitos enviado para o e-mail cadastrado e defina sua nova senha.
              </p>
            </div>

            {/* Code input */}
            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4 group-focus-within:text-emerald-500 transition-colors">
                Código de Verificação
              </label>
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="modern-input w-full text-center text-2xl font-black tracking-[0.5rem]"
                placeholder="000000"
                maxLength={6}
                inputMode="numeric"
              />
            </div>

            {/* New password */}
            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4 group-focus-within:text-emerald-500 transition-colors">
                Nova Senha
              </label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={novaSenha}
                  onChange={e => setNovaSenha(e.target.value)}
                  className="modern-input w-full pl-10 pr-12"
                  placeholder="••••••••"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password strength indicators */}
              {novaSenha && (
                <div className="space-y-1 pt-1 pl-1">
                  {passwordRules.map(rule => (
                    <div key={rule.label} className={`flex items-center gap-2 text-[10px] font-bold transition-colors ${rule.ok ? 'text-emerald-500' : 'text-slate-400'}`}>
                      <div className={`w-3 h-3 rounded-full border-2 flex items-center justify-center transition-all ${rule.ok ? 'border-emerald-500 bg-emerald-500' : 'border-slate-400'}`}>
                        {rule.ok && <div className="w-1 h-1 bg-white rounded-full" />}
                      </div>
                      {rule.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Confirm password */}
            <div className="space-y-2 group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-4 group-focus-within:text-emerald-500 transition-colors">
                Confirmar Nova Senha
              </label>
              <input
                type="password"
                value={confirmarSenha}
                onChange={e => setConfirmarSenha(e.target.value)}
                className={`modern-input w-full ${confirmarSenha && novaSenha !== confirmarSenha ? '!border-red-500/50' : ''}`}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </div>

            <button
              type="submit"
              disabled={isPending || code.length < 6 || !novaSenha || novaSenha !== confirmarSenha}
              className="modern-btn-primary w-full h-14 text-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? <Loader2 className="animate-spin" size={20} /> : <ShieldCheck size={18} className="text-[#080a0c]" />}
              {isPending ? 'REDEFININDO...' : 'REDEFINIR SENHA'}
            </button>

            <button
              type="button"
              onClick={() => { setStep('request'); setError(''); setCode(''); setNovaSenha(''); setConfirmarSenha(''); }}
              className="flex items-center justify-center gap-2 w-full text-xs text-muted-foreground hover:text-foreground transition-colors font-semibold"
            >
              <ArrowLeft size={14} />
              Solicitar novo código
            </button>
          </form>
        )}

        {/* STEP 3 — Success */}
        {step === 'success' && (
          <div className="text-center space-y-6 py-4">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border-2 border-emerald-500/30 flex items-center justify-center animate-in zoom-in-75 duration-500">
                <CheckCircle2 size={40} className="text-emerald-500" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-foreground">Senha Redefinida!</h2>
              <p className="text-sm text-muted-foreground">
                Sua senha foi alterada com sucesso. Você já pode fazer o login com a nova senha.
              </p>
            </div>
            <button
              onClick={() => router.push('/login')}
              className="modern-btn-primary w-full h-14 text-xs"
            >
              <ShieldCheck size={18} className="text-[#080a0c]" />
              IR PARA O LOGIN
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

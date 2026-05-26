"use client";

import { useState, useTransition } from "react";
import {
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  Check,
  AlertCircle,
  User,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { changePassword } from "@/app/actions/password";

interface Props {
  login: string;
}

export function AlterarSenhaClient({ login }: Props) {
  const [isPending, startTransition] = useTransition();
  const [senhaAntiga, setSenhaAntiga] = useState("");
  const [senhaNova, setSenhaNova] = useState("");
  const [senhaConfirma, setSenhaConfirma] = useState("");
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const passwordsMatch = senhaNova === senhaConfirma && senhaNova.length > 0;
  const isValid =
    senhaAntiga.length >= 5 && senhaNova.length >= 5 && passwordsMatch;

  const handleSubmit = () => {
    if (!isValid) return;

    setError("");
    setSuccess(false);

    const formData = new FormData();
    formData.append("senha_antiga", senhaAntiga);
    formData.append("senha_nova", senhaNova);

    startTransition(async () => {
      const result = await changePassword(formData);
      if (result.success) {
        setSuccess(true);
        setSenhaAntiga("");
        setSenhaNova("");
        setSenhaConfirma("");
        setTimeout(() => setSuccess(false), 5000);
      } else {
        setError(result.error || "Erro ao alterar a senha.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Main Card */}
      <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
        <div className="p-6 border-b border-neutral-700/50 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
            <KeyRound className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Alterar Senha
            </h2>
            <p className="text-xs text-neutral-500">
              Preencha os campos abaixo para atualizar sua senha
            </p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 animate-in fade-in slide-in-from-top-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-sm text-red-400 font-semibold">{error}</p>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 animate-in fade-in slide-in-from-top-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <p className="text-sm text-emerald-400 font-semibold">
                Senha alterada com sucesso!
              </p>
            </div>
          )}

          {/* Login (read-only) */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-1.5">
              <User className="w-3 h-3" />
              Login
            </label>
            <input
              type="text"
              value={login}
              readOnly
              className="w-full bg-neutral-800/80 border border-neutral-700/50 rounded-xl px-4 py-3 text-sm text-neutral-400 font-mono cursor-not-allowed"
            />
          </div>

          {/* Senha Antiga */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-1.5">
              <Lock className="w-3 h-3" />
              Senha Antiga
            </label>
            <div className="relative">
              <input
                type={showOld ? "text" : "password"}
                value={senhaAntiga}
                onChange={(e) => {
                  setSenhaAntiga(e.target.value);
                  setError("");
                }}
                placeholder="Digite sua senha atual"
                className="w-full bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20 transition-all pr-12"
              />
              <button
                type="button"
                onClick={() => setShowOld(!showOld)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-neutral-500 hover:text-neutral-300 transition-colors"
              >
                {showOld ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Nova Senha */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-1.5">
              <KeyRound className="w-3 h-3" />
              Nova Senha
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={senhaNova}
                onChange={(e) => setSenhaNova(e.target.value)}
                placeholder="Digite a nova senha (mín. 5 caracteres)"
                className={`w-full bg-neutral-800/60 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-600 focus:outline-none transition-all pr-12 ${
                  senhaNova.length > 0 && senhaNova.length < 5
                    ? "border-red-500/50 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
                    : "border-neutral-700/50 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-neutral-500 hover:text-neutral-300 transition-colors"
              >
                {showNew ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {senhaNova.length > 0 && senhaNova.length < 5 && (
              <p className="text-[10px] text-red-400 font-bold ml-1">
                Mínimo 5 caracteres
              </p>
            )}
          </div>

          {/* Confirmar Nova Senha */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-1.5">
              <KeyRound className="w-3 h-3" />
              Confirmar Nova Senha
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={senhaConfirma}
                onChange={(e) => setSenhaConfirma(e.target.value)}
                placeholder="Repita a nova senha"
                className={`w-full bg-neutral-800/60 border rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-600 focus:outline-none transition-all pr-12 ${
                  senhaConfirma.length > 0 && !passwordsMatch
                    ? "border-red-500/50 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
                    : senhaConfirma.length > 0 && passwordsMatch
                    ? "border-emerald-500/50 focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20"
                    : "border-neutral-700/50 focus:border-amber-500/50 focus:ring-1 focus:ring-amber-500/20"
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-neutral-500 hover:text-neutral-300 transition-colors"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {senhaConfirma.length > 0 && !passwordsMatch && (
              <p className="text-[10px] text-red-400 font-bold ml-1">
                As senhas não coincidem
              </p>
            )}
            {senhaConfirma.length > 0 && passwordsMatch && (
              <p className="text-[10px] text-emerald-400 font-bold ml-1 flex items-center gap-1">
                <Check className="w-3 h-3" /> Senhas coincidem
              </p>
            )}
          </div>

          {/* Gravar Button */}
          <div className="pt-2">
            <button
              onClick={handleSubmit}
              disabled={isPending || !isValid}
              className={`w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-sm font-bold uppercase tracking-wider transition-all ${
                success
                  ? "bg-emerald-500 text-black"
                  : isValid
                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20"
                  : "bg-neutral-800/60 text-neutral-600 border border-neutral-700/30 cursor-not-allowed"
              }`}
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : success ? (
                <Check className="w-4 h-4" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              {isPending
                ? "Gravando..."
                : success
                ? "Senha Alterada!"
                : "Gravar"}
            </button>
          </div>
        </div>
      </div>

      {/* Security Notice */}
      <div className="text-center">
        <p className="text-[9px] text-neutral-600 font-bold uppercase tracking-[0.3em]">
          Criptografia MD5 Legacy-Compatible • Sessão JWT Protegida
        </p>
      </div>
    </div>
  );
}

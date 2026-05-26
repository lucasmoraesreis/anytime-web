"use client";

import { useState, useEffect } from "react";
import { X, Check, Loader2, User } from "lucide-react";
import { createPessoa, updatePessoa } from "@/app/actions/system.actions";

interface PessoaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  pessoa?: any;
  onSuccess: () => void;
}

export function PessoaFormModal({ isOpen, onClose, pessoa, onSuccess }: PessoaFormModalProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    no_pessoa: "",
    nu_cpf: "",
    ds_email: ""
  });

  useEffect(() => {
    if (pessoa && isOpen) {
      setFormData({
        no_pessoa: pessoa.no_pessoa || "",
        nu_cpf: pessoa.nu_cpf || "",
        ds_email: pessoa.ds_email || ""
      });
    } else {
      setFormData({
        no_pessoa: "",
        nu_cpf: "",
        ds_email: ""
      });
    }
    setError(null);
  }, [pessoa, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.no_pessoa.trim()) {
      setError("Nome completo é obrigatório.");
      return;
    }

    setSaving(true);
    setError(null);

    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => fd.append(k, v));

    let res;
    if (pessoa) {
      res = await updatePessoa(pessoa.co_seq_pessoa, fd);
    } else {
      res = await createPessoa(fd);
    }

    setSaving(false);

    if (res.success) {
      onSuccess();
    } else {
      setError(res.error || "Erro ao salvar pessoa.");
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-neutral-900 border border-neutral-700/80 rounded-2xl shadow-2xl w-full max-w-lg flex flex-col zoom-in-95 animate-in overflow-hidden">
        <div className="flex items-center justify-between p-5 border-b border-neutral-800 bg-neutral-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <User className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white leading-tight">
                {pessoa ? "Editar Pessoa Física" : "Nova Pessoa Física"}
              </h3>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-neutral-500 hover:text-white bg-neutral-800/50 hover:bg-neutral-800 rounded-lg transition-colors">
            <X className="w-5 h-5"/>
          </button>
        </div>
        
        <form id="pessoa-form" onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg mb-4">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Nome Completo *</label>
            <input 
              autoFocus
              name="no_pessoa"
              value={formData.no_pessoa}
              onChange={e => setFormData({...formData, no_pessoa: e.target.value})}
              className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">CPF</label>
              <input 
                name="nu_cpf"
                value={formData.nu_cpf}
                onChange={e => setFormData({...formData, nu_cpf: e.target.value})}
                className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm font-mono text-white outline-none transition-colors"
              />
            </div>
            <div className="space-y-1.5">
               <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">E-mail</label>
               <input 
                 type="email"
                 name="ds_email"
                 value={formData.ds_email}
                 onChange={e => setFormData({...formData, ds_email: e.target.value})}
                 className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
               />
            </div>
          </div>
        </form>

        <div className="p-5 border-t border-neutral-800 flex justify-end gap-3 bg-neutral-950/50">
          <button onClick={onClose} type="button" className="px-5 py-2.5 text-sm font-medium bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg transition-all">
            Cancelar
          </button>
          <button form="pessoa-form" type="submit" disabled={saving} className="px-5 py-2.5 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all disabled:opacity-50 flex items-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4"/>}
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}

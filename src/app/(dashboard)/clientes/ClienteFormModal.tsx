"use client";

import { useState, useEffect } from "react";
import { X, Check, Loader2, Building2 } from "lucide-react";
import { createCliente, updateCliente } from "@/app/actions/system.actions";

import { SenhasTabClient } from "./SenhasTabClient";
import { DocumentosTabClient } from "./DocumentosTabClient";

interface ClienteFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  cliente?: any; // If provided, editing. Else, creating.
  onSuccess: () => void;
}

export function ClienteFormModal({ isOpen, onClose, cliente, onSuccess }: ClienteFormModalProps) {
  const [activeTab, setActiveTab] = useState<'dados' | 'senhas' | 'documentos'>('dados');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    no_razao_social: "",
    no_fantasia: "",
    nu_cnpj: "",
    ds_endereco: "",
    ds_bairro: "",
    ds_cidade: "",
    ds_uf: "",
    nu_cep: "",
    st_fornecedor: "N"
  });

  useEffect(() => {
    if (cliente && isOpen) {
      setFormData({
        no_razao_social: cliente.no_razao_social || "",
        no_fantasia: cliente.no_fantasia || "",
        nu_cnpj: cliente.nu_cnpj || "",
        ds_endereco: cliente.ds_endereco || "",
        ds_bairro: cliente.ds_bairro || "",
        ds_cidade: cliente.ds_cidade || "",
        ds_uf: cliente.ds_uf || "",
        nu_cep: cliente.nu_cep || "",
        st_fornecedor: cliente.st_fornecedor || "N"
      });
    } else {
      setFormData({
        no_razao_social: "",
        no_fantasia: "",
        nu_cnpj: "",
        ds_endereco: "",
        ds_bairro: "",
        ds_cidade: "",
        ds_uf: "",
        nu_cep: "",
        st_fornecedor: "N"
      });
    }
    setError(null);
  }, [cliente, isOpen]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData.no_razao_social.trim() || !formData.nu_cnpj.trim()) {
      setError("Razão Social e CNPJ são obrigatórios.");
      return;
    }

    setSaving(true);
    setError(null);

    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => fd.append(k, v));

    let res;
    if (cliente) {
      res = await updateCliente(cliente.co_seq_pessoa_juridica, fd);
    } else {
      res = await createCliente(fd);
    }

    setSaving(false);

    if (res.success) {
      onSuccess();
    } else {
      setError(res.error || "Erro ao salvar.");
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-neutral-900 border border-neutral-700/80 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col zoom-in-95 animate-in">
        <div className="flex items-center justify-between p-5 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Building2 className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white leading-tight">
                {cliente ? "Editar Empresa" : "Nova Empresa"}
              </h3>
              <p className="text-sm text-neutral-400">
                Preencha os dados da pessoa jurídica
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-neutral-500 hover:text-white bg-neutral-800/50 hover:bg-neutral-800 rounded-lg transition-colors">
            <X className="w-5 h-5"/>
          </button>
        </div>
        
        <div className="flex border-b border-neutral-800 px-5 pt-2 gap-4">
          <button onClick={() => setActiveTab('dados')} className={`px-2 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'dados' ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-neutral-500 hover:text-neutral-300'}`}>Dados Gerais</button>
          {cliente && (
            <>
              <button onClick={() => setActiveTab('senhas')} className={`px-2 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'senhas' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-neutral-500 hover:text-neutral-300'}`}>Senhas & Acessos</button>
              <button onClick={() => setActiveTab('documentos')} className={`px-2 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'documentos' ? 'border-orange-500 text-orange-400' : 'border-transparent text-neutral-500 hover:text-neutral-300'}`}>Documentos</button>
            </>
          )}
        </div>

        <div className="p-5 flex-1 overflow-y-auto custom-scrollbar">
          {error && (
            <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
              {error}
            </div>
          )}

          {activeTab === 'dados' && (
            <form id="cliente-form" onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Razão Social *</label>
                <input 
                  autoFocus
                  name="no_razao_social"
                  value={formData.no_razao_social}
                  onChange={handleChange}
                  placeholder="Razão Social Ltda"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Nome Fantasia</label>
                <input 
                  name="no_fantasia"
                  value={formData.no_fantasia}
                  onChange={handleChange}
                  placeholder="Nome Fantasia"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">CNPJ *</label>
                <input 
                  name="nu_cnpj"
                  value={formData.nu_cnpj}
                  onChange={handleChange}
                  placeholder="00.000.000/0000-00"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm font-mono text-white outline-none transition-colors"
                />
              </div>
            </div>

            <hr className="border-neutral-800" />

            <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
              <div className="space-y-1.5 md:col-span-4">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Endereço (Rua e Num)</label>
                <input 
                  name="ds_endereco"
                  value={formData.ds_endereco}
                  onChange={handleChange}
                  placeholder="Ex: Av Paulista, 1000"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Bairro</label>
                <input 
                  name="ds_bairro"
                  value={formData.ds_bairro}
                  onChange={handleChange}
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">CEP</label>
                <input 
                  name="nu_cep"
                  value={formData.nu_cep}
                  onChange={handleChange}
                  placeholder="00000-000"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm font-mono text-white outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5 md:col-span-3">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Cidade</label>
                <input 
                  name="ds_cidade"
                  value={formData.ds_cidade}
                  onChange={handleChange}
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5 md:col-span-1">
                <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">UF</label>
                <input 
                  name="ds_uf"
                  value={formData.ds_uf}
                  onChange={handleChange}
                  maxLength={2}
                  placeholder="SP"
                  className="w-full bg-neutral-950 border border-neutral-700 focus:border-indigo-500/50 rounded-lg px-4 py-2.5 text-sm text-white uppercase outline-none transition-colors"
                />
              </div>
            </div>

            <hr className="border-neutral-800" />

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-neutral-400 uppercase tracking-wider block">Classificação</label>
              <div className="flex items-center gap-4 p-4 border border-neutral-800 rounded-lg bg-neutral-950/50">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                  <input type="radio" name="st_fornecedor" value="N" checked={formData.st_fornecedor === "N"} onChange={handleChange} className="accent-indigo-500" />
                  Cliente Padrão
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                  <input type="radio" name="st_fornecedor" value="S" checked={formData.st_fornecedor === "S"} onChange={handleChange} className="accent-indigo-500" />
                  É Fornecedor
                </label>
              </div>
            </div>
          </form>
          )}

          {activeTab === 'senhas' && cliente && (
            <SenhasTabClient clienteId={cliente.co_seq_pessoa_juridica} />
          )}

          {activeTab === 'documentos' && cliente && (
            <DocumentosTabClient clienteId={cliente.co_seq_pessoa_juridica} />
          )}
        </div>

        <div className="p-5 border-t border-neutral-800 flex justify-end gap-3 bg-neutral-900/50 rounded-b-2xl">
          <button onClick={onClose} type="button" className="px-5 py-2.5 text-sm font-medium bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg transition-all">
            {activeTab === 'dados' ? 'Cancelar' : 'Fechar'}
          </button>
          
          {activeTab === 'dados' && (
            <button form="cliente-form" type="submit" disabled={saving} className="px-5 py-2.5 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-all disabled:opacity-50 flex items-center gap-2">
              {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Check className="w-4 h-4"/>}
              Salvar Dados
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

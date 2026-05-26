"use client";

import { useEffect, useState, useTransition } from "react";
import { createOrdemServico } from "@/app/actions/system.actions";
import { 
  ClipboardList, User, Calendar, Clock, AlertCircle, 
  CheckCircle2, ArrowLeft, Loader2, Info, UserPlus, X
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AbrirChamadoPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string; missing?: string[] } | null>(null);
  const [clientes, setClientes] = useState<any[]>([]);
  const [clientesPF, setClientesPF] = useState<any[]>([]);
  const [tecnicos, setTecnicos] = useState<any[]>([]);
  const [tipos, setTipos] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [tecnicosAdicionais, setTecnicosAdicionais] = useState<string[]>([]);
  const [showAddTech, setShowAddTech] = useState(false);
  
  const [formData, setFormData] = useState({
    tp_cliente: "PJ",
    co_cliente: "",
    co_cliente_pf: "",
    dt_inicio: new Date().toISOString().split('T')[0],
    hr_inicio: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    co_categoria: "",
    ds_problema: "",
    ds_sugestao: "",
    dt_limite: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    co_tecnico: "",
    co_tipo_servico: "",
    // Agendamento (optional)
    dt_agenda: "",
    hr_agenda_inicio: "",
    hr_agenda_fim: "",
    co_tecnico_agenda: ""
  });

  useEffect(() => {
    fetch("/api/lookup-data")
      .then(r => r.json())
      .then(d => {
        setClientes(d.clientes || []);
        setClientesPF(d.clientesPF || []);
        setTecnicos(d.tecnicos || []);
        setTipos(d.tipos || []);
        setCategorias(d.categorias || []);
      })
      .catch(() => {});
  }, []);

  function validate() {
    const errors = [];
    if (formData.tp_cliente === "PJ" && !formData.co_cliente) errors.push("Cliente Pessoa Jurídica");
    if (formData.tp_cliente === "PF" && !formData.co_cliente_pf) errors.push("Cliente Pessoa Física");
    if (!formData.co_tecnico) errors.push("Técnico Responsável");
    if (!formData.co_tipo_servico) errors.push("Tipo de Serviço");
    if (!formData.co_categoria) errors.push("Categoria do Problema");
    if (!formData.ds_problema.trim()) errors.push("Descrição do Problema");
    if (!formData.dt_limite) errors.push("Data Limite");
    if (!formData.dt_inicio) errors.push("Data do Chamado");
    if (!formData.hr_inicio) errors.push("Hora do Chamado");

    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    
    if (errors.length > 0) {
      setMsg({ 
        type: "error", 
        text: "Existem campos obrigatórios não preenchidos:", 
        missing: errors 
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      payload.append(key, value);
    });
    if (tecnicosAdicionais.length > 0) {
      payload.append("tecnicos_adicionais", JSON.stringify(tecnicosAdicionais.map(Number)));
    }

    startTransition(async () => {
      const result = await createOrdemServico(payload);
      if (result.success) {
        setMsg({ type: "ok", text: `Chamado #${result.data?.nu_chamado} aberto com sucesso!` });
        setTimeout(() => router.push("/dashboard"), 2000);
      } else {
        setMsg({ type: "error", text: result.error || "Erro ao abrir chamado" });
      }
    });
  }

  const handleInputChange = (e: any) => {
    const { name, value } = e.target;
    if (name === "tp_cliente") {
      setFormData(prev => ({ 
        ...prev, 
        [name]: value,
        co_cliente: "",
        co_cliente_pf: ""
      }));
    } else if (name === "dt_agenda" && value) {
      // Regra: SLA baseia-se na data do agendamento (D+1 default), invés do timestamp central de criação
      const dateAgenda = new Date(value + "T12:00:00");
      dateAgenda.setDate(dateAgenda.getDate() + 1); // Exemplo de SLA de 1 dia sobre agendamento
      setFormData(prev => ({ 
        ...prev, 
        [name]: value,
        dt_limite: dateAgenda.toISOString().split('T')[0]
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 font-sans pb-12">
      <div className="max-w-[1200px] mx-auto px-4 py-8 space-y-6">
        
        {/* Header Classic Style */}
        <div className="bg-emerald-700 rounded-t-xl py-3 px-6 shadow-lg border-b border-emerald-600">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-wider text-white uppercase flex items-center gap-3">
              <ClipboardList className="w-6 h-6" />
              Abertura de Ordem de Serviço
            </h1>
            <Link href="/dashboard" className="text-white/80 hover:text-white transition-colors flex items-center gap-1 text-sm font-medium">
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </Link>
          </div>
        </div>

        {/* Alerts */}
        {msg && (
          <div className={`p-5 rounded-xl border animate-in fade-in slide-in-from-top-4 duration-300 ${
            msg.type === 'ok' 
              ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400' 
              : 'bg-red-950/20 border-red-500/30 text-red-400 shadow-lg shadow-red-900/10'
          }`}>
            <div className="flex items-start gap-4">
              {msg.type === 'ok' ? <CheckCircle2 className="w-6 h-6 flex-shrink-0" /> : <AlertCircle className="w-6 h-6 flex-shrink-0" />}
              <div>
                <p className="font-bold text-base">{msg.text}</p>
                {msg.missing && (
                  <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-y-1 gap-x-6 list-disc list-inside text-sm text-red-400/80">
                    {msg.missing.map((err, idx) => <li key={idx}>{err}</li>)}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-neutral-900 border border-neutral-800 rounded-b-xl shadow-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
            
            {/* Left Column (Main Form) */}
            <div className="lg:col-span-8 p-6 space-y-8 border-r border-neutral-800">
              
              {/* Tipo de Cliente Section */}
              <div className="space-y-4">
                <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md">
                  <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest">Tipo de Cliente</h2>
                </div>
                <div className="flex items-center gap-8 pl-1">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input 
                      type="radio" 
                      name="tp_cliente" 
                      value="PJ" 
                      checked={formData.tp_cliente === "PJ"}
                      onChange={handleInputChange}
                      className="w-5 h-5 accent-emerald-500" 
                    />
                    <span className="text-sm font-semibold text-neutral-300 group-hover:text-white transition-colors tracking-wide">Pessoa Jurídica</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input 
                      type="radio" 
                      name="tp_cliente" 
                      value="PF" 
                      checked={formData.tp_cliente === "PF"}
                      onChange={handleInputChange} 
                      className="w-5 h-5 accent-emerald-500" 
                    />
                    <span className="text-sm font-semibold text-neutral-300 group-hover:text-white transition-colors tracking-wide">Pessoa Física</span>
                  </label>
                </div>

                <div className="pt-2 transition-all duration-300">
                  {formData.tp_cliente === "PJ" && (
                    <div className="animate-in fade-in slide-in-from-left-2 duration-300">
                      <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-2 px-1">Cliente (Pessoa Jurídica / Empresa)</label>
                      <select 
                        name="co_cliente" 
                        value={formData.co_cliente}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="">[ SELECIONE O CLIENTE PESSOA JURÍDICA ]</option>
                        {clientes.map((c: any) => (
                          <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>
                            {c.no_fantasia || c.no_razao_social}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {formData.tp_cliente === "PF" && (
                    <div className="animate-in fade-in slide-in-from-right-2 duration-300">
                      <label className="block text-[11px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-2 px-1">Cliente (Pessoa Física)</label>
                      <select 
                        name="co_cliente_pf" 
                        value={formData.co_cliente_pf}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="">[ SELECIONE O CLIENTE PESSOA FÍSICA ]</option>
                        {clientesPF?.map((p: any) => (
                          <option key={p.co_seq_pessoa} value={p.co_seq_pessoa}>
                            {p.no_pessoa} {p.nu_cpf ? `- ${p.nu_cpf}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {/* Data/Hora Chamado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5" /> Data do Chamado
                    </h2>
                  </div>
                  <input 
                    type="date" 
                    name="dt_inicio" 
                    value={formData.dt_inicio}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all" 
                  />
                </div>
                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" /> Hora do Chamado
                    </h2>
                  </div>
                  <input 
                    type="time" 
                    name="hr_inicio" 
                    value={formData.hr_inicio}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all" 
                  />
                </div>
              </div>

              {/* Categoria e Problema */}
              <div className="space-y-6">
                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest">Categoria do Problema</h2>
                  </div>
                  <select 
                    name="co_categoria" 
                    value={formData.co_categoria}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all cursor-pointer"
                  >
                    <option value="">[ SELECIONE A CATEGORIA ]</option>
                    {categorias.map((cat: any) => (
                      <option key={cat.co_seq_categoria_problema} value={cat.co_seq_categoria_problema}>
                        {cat.ds_categoria_problema}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest">Descrição do Problema</h2>
                  </div>
                  <textarea 
                    name="ds_problema" 
                    rows={4} 
                    value={formData.ds_problema}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all resize-none placeholder:text-neutral-600" 
                    placeholder="Especifique o erro ou defeito reportado..." 
                  />
                </div>

                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest">Sugestões para Atendimento</h2>
                  </div>
                  <textarea 
                    name="ds_sugestao" 
                    rows={2} 
                    value={formData.ds_sugestao}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all resize-none placeholder:text-neutral-600" 
                    placeholder="Dicas ou orientações para o técnico..." 
                  />
                </div>
              </div>

              {/* Data Limite e Técnico */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest flex items-center gap-2">
                       Data Limite
                    </h2>
                  </div>
                  <input 
                    type="date" 
                    name="dt_limite" 
                    value={formData.dt_limite}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all" 
                  />
                </div>
                <div>
                  <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-emerald-500 rounded-r-md mb-4">
                    <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest">Técnico Designado</h2>
                  </div>
                  <select 
                    name="co_tecnico" 
                    value={formData.co_tecnico}
                    onChange={handleInputChange}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-4 py-3 text-sm text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 outline-none transition-all cursor-pointer"
                  >
                    <option value="">[ SELECIONE O TÉCNICO ]</option>
                    {tecnicos.map((t: any) => (
                      <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>
                        {t.pessoa?.no_pessoa || `Func. #${t.co_seq_funcionario}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Técnicos Adicionais */}
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="bg-neutral-800/50 px-4 py-2 border-l-4 border-amber-500 rounded-r-md">
                  <h2 className="text-sm font-bold text-neutral-300 uppercase tracking-widest flex items-center gap-2">
                    <UserPlus className="w-3.5 h-3.5 text-amber-500" />
                    Técnicos Adicionais
                  </h2>
                </div>

                {/* Chips dos técnicos adicionais selecionados */}
                {tecnicosAdicionais.length > 0 && (
                  <div className="flex flex-wrap gap-2 pl-1">
                    {tecnicosAdicionais.map(techId => {
                      const tech = tecnicos.find((t: any) => String(t.co_seq_funcionario) === techId);
                      return (
                        <div
                          key={techId}
                          className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-lg text-xs font-bold animate-in fade-in zoom-in duration-200"
                        >
                          <User className="w-3 h-3" />
                          <span>{tech?.pessoa?.no_pessoa || `Func. #${techId}`}</span>
                          <button
                            type="button"
                            onClick={() => setTecnicosAdicionais(prev => prev.filter(id => id !== techId))}
                            className="ml-1 p-0.5 rounded-full hover:bg-amber-500/20 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Seletor para adicionar técnico */}
                {showAddTech ? (
                  <div className="flex items-center gap-3 pl-1 animate-in fade-in slide-in-from-left-2 duration-300">
                    <select
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val && !tecnicosAdicionais.includes(val) && val !== formData.co_tecnico) {
                          setTecnicosAdicionais(prev => [...prev, val]);
                        }
                        e.target.value = "";
                      }}
                      className="flex-1 bg-neutral-950 border border-amber-500/30 rounded-lg px-4 py-3 text-sm text-white focus:border-amber-500 focus:ring-1 focus:ring-amber-500/20 outline-none transition-all cursor-pointer"
                    >
                      <option value="">[ SELECIONE UM TÉCNICO ADICIONAL ]</option>
                      {tecnicos
                        .filter((t: any) =>
                          String(t.co_seq_funcionario) !== formData.co_tecnico &&
                          !tecnicosAdicionais.includes(String(t.co_seq_funcionario))
                        )
                        .map((t: any) => (
                          <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>
                            {t.pessoa?.no_pessoa || `Func. #${t.co_seq_funcionario}`}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowAddTech(false)}
                      className="p-2.5 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-400 hover:text-white hover:bg-neutral-700 transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowAddTech(true)}
                    className="flex items-center gap-2 text-amber-500 hover:text-amber-400 text-xs font-bold uppercase tracking-wider pl-1 group transition-colors"
                  >
                    <div className="p-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 group-hover:bg-amber-500/10 transition-colors">
                      <UserPlus className="w-3.5 h-3.5" />
                    </div>
                    Adicionar mais um técnico a mesma OS
                  </button>
                )}
              </div>

              {/* Agendamento (Optional Section) */}
              <div className="pt-6 border-t border-neutral-800">
                <div className="bg-neutral-800 rounded-xl p-6 border border-neutral-700/50">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-2 h-8 bg-neutral-600 rounded-full" />
                    <h2 className="text-lg font-bold text-white tracking-widest uppercase">Dados Agendamento</h2>
                    <span className="text-[10px] font-bold text-neutral-500 ml-auto bg-neutral-950 px-2 py-1 rounded border border-neutral-800 tracking-tighter uppercase">Opcional</span>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-neutral-500 uppercase px-1">Data Agendamento</label>
                      <input 
                        type="date" 
                        name="dt_agenda" 
                        value={formData.dt_agenda}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-950 border border-neutral-700/50 rounded-lg px-4 py-2.5 text-sm text-white focus:border-emerald-500/50 outline-none transition-all" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-neutral-500 uppercase px-1">Hora Início</label>
                      <input 
                        type="time" 
                        name="hr_agenda_inicio" 
                        value={formData.hr_agenda_inicio}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-950 border border-neutral-700/50 rounded-lg px-4 py-2.5 text-sm text-white focus:border-emerald-500/50 outline-none transition-all" 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-neutral-500 uppercase px-1">Hora Fim</label>
                      <input 
                        type="time" 
                        name="hr_agenda_fim" 
                        value={formData.hr_agenda_fim}
                        onChange={handleInputChange}
                        className="w-full bg-neutral-950 border border-neutral-700/50 rounded-lg px-4 py-2.5 text-sm text-white focus:border-emerald-500/50 outline-none transition-all" 
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-neutral-500 uppercase px-1">Técnico Agendamento</label>
                    <select 
                      name="co_tecnico_agenda" 
                      value={formData.co_tecnico_agenda}
                      onChange={handleInputChange}
                      className="w-full bg-neutral-950 border border-neutral-700/50 rounded-lg px-4 py-2.5 text-sm text-white focus:border-emerald-500/50 outline-none transition-all cursor-pointer"
                    >
                      <option value="">[ SELECIONE O TÉCNICO ]</option>
                      {tecnicos.map((t: any) => (
                        <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>
                          {t.pessoa?.no_pessoa}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side Panel (Service Types) */}
            <div className="lg:col-span-4 bg-neutral-950/50 p-6 flex flex-col h-full">
              <div className="bg-neutral-800 rounded-t-xl py-4 px-6 border-b-2 border-emerald-500 mb-6">
                <h2 className="text-sm font-black text-white uppercase tracking-widest text-center flex items-center justify-center gap-3">
                   Tipo de Ordem de Serviço
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2 max-h-[800px]">
                {tipos.map((t: any) => (
                  <label 
                    key={t.co_seq_tipo_servico} 
                    className={`flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition-all group ${
                      formData.co_tipo_servico === String(t.co_seq_tipo_servico)
                        ? "bg-emerald-500/10 border-emerald-500 text-emerald-100 shadow-sm"
                        : "bg-neutral-900/50 border-neutral-800 text-neutral-400 hover:border-neutral-700 hover:bg-neutral-900"
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                      formData.co_tipo_servico === String(t.co_seq_tipo_servico)
                        ? "border-emerald-500 bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]"
                        : "border-neutral-700 group-hover:border-neutral-500"
                    }`}>
                      {formData.co_tipo_servico === String(t.co_seq_tipo_servico) && (
                        <div className="w-1.5 h-1.5 rounded-full bg-white shadow-inner" />
                      )}
                    </div>
                    <input 
                      type="radio" 
                      name="co_tipo_servico" 
                      value={t.co_seq_tipo_servico}
                      checked={formData.co_tipo_servico === String(t.co_seq_tipo_servico)}
                      onChange={handleInputChange}
                      className="hidden" 
                    />
                    <span className="text-xs font-bold leading-tight">{t.ds_tipo_servico}</span>
                  </label>
                ))}
                
                {tipos.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-neutral-600 gap-4">
                    <Info className="w-10 h-10 opacity-20" />
                    <p className="text-xs font-bold uppercase tracking-widest">Carregando tipos...</p>
                  </div>
                )}
              </div>

              {/* Mandatory fields info */}
              <div className="mt-8 p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <p className="text-[10px] font-bold text-amber-500/80 leading-relaxed uppercase tracking-wider">
                    Nota: Todos os campos destacados em verde são obrigatórios para a abertura oficial da ordem de serviço.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="bg-neutral-950 border-t border-neutral-800 p-6 flex items-center justify-center gap-6">
            <button 
              type="submit" 
              disabled={isPending}
              className="px-12 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-[0.2em] rounded-xl transition-all shadow-xl shadow-emerald-900/20 active:scale-[0.97] disabled:opacity-50 flex items-center gap-3 border border-emerald-500"
            >
              {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Gravar"}
            </button>
            <Link 
              href="/dashboard"
              className="px-12 py-4 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-black uppercase tracking-[0.2em] rounded-xl transition-all border border-neutral-700 active:scale-[0.97]"
            >
              Voltar
            </Link>
          </div>
        </form>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #059669;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #10b981;
        }
      `}</style>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { Plus, Pencil, Trash2, Search, Check, X, AlertCircle, Loader2, Car, Navigation, Edit2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createRota, updateRota, deleteRota, setGasolinaPrice } from "@/app/actions/rota.actions";

interface Rota {
  co_seq_rota: number;
  co_funcionario: number | null;
  co_veiculo: number | null;
  co_cliente: number | null;
  co_ordem_servico: number | null;
  dt_rota: string | null;
  nu_km_inicial: number | null;
  nu_km_final: number | null;
  ds_rota: string | null;
  ds_destino: string | null;
  funcionario: { pessoa: { no_pessoa: string } } | null;
  veiculo: { ds_marca: string | null; ds_modelo: string; nu_consumo: string | null } | null;
  cliente: { no_razao_social: string } | null;
  ordem_servico?: { nu_chamado: string; co_seq_ordem_servico: number } | null;
  isIntervencao?: boolean;
  nu_deslocamento?: number | null;
}

interface Funcionario {
  co_seq_funcionario: number;
  pessoa: { no_pessoa: string };
}

interface Veiculo {
  co_seq_veiculo: number;
  ds_marca: string | null;
  ds_modelo: string;
  nu_consumo: string | null;
}

interface Cliente {
  co_seq_pessoa_juridica: number;
  no_razao_social: string;
}

interface Props {
  rotas: Rota[];
  funcionarios: Funcionario[];
  veiculos: Veiculo[];
  clientes: Cliente[];
  ordensServico: { co_seq_ordem_servico: number; nu_chamado: string; cliente: { no_razao_social: string } | null }[];
  ultimaGasolina: { nu_valor: string; dt_gasolina: string } | null;
}

export function RotaClient({ rotas, funcionarios, veiculos, clientes, ordensServico, ultimaGasolina }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const precoGasolina = ultimaGasolina ? parseFloat(ultimaGasolina.nu_valor) : 0;

  const [ajudaCustoPorKm, setAjudaCustoPorKm] = useState(1.20);
  const [editingAjuda, setEditingAjuda] = useState(false);
  const [ajudaInput, setAjudaInput] = useState("1.20");

  const [editingGas, setEditingGas] = useState(false);
  const [gasInput, setGasInput] = useState(precoGasolina.toFixed(2).replace(".", ","));

  function confirmAjuda() {
    const val = parseFloat(ajudaInput.replace(",", "."));
    if (!isNaN(val) && val >= 0) setAjudaCustoPorKm(val);
    setEditingAjuda(false);
  }

  async function confirmGas() {
    const val = parseFloat(gasInput.replace(",", "."));
    if (isNaN(val) || val <= 0) return setEditingGas(false);
    
    setProcessingId(-2);
    const res = await setGasolinaPrice(val);
    setProcessingId(null);
    
    if (res.success) {
      notify("success", "Preço da gasolina atualizado!");
      setEditingGas(false);
      startTransition(() => router.refresh());
    } else {
      notify("error", "Erro ao atualizar gasolina.");
    }
  }

  const defaultForm = {
    co_funcionario: "",
    co_veiculo: "",
    co_cliente: "",
    co_ordem_servico: "",
    dt_rota: new Date().toISOString().split("T")[0],
    nu_km_inicial: "",
    nu_km_final: "",
    ds_destino: "",
    ds_rota: "",
  };
  const [formData, setFormData] = useState(defaultForm);

  const filtered = rotas.filter((r) => {
    const term = searchTerm.toLowerCase();
    return (
      (r.funcionario?.pessoa?.no_pessoa || "").toLowerCase().includes(term) ||
      (r.cliente?.no_razao_social || "").toLowerCase().includes(term) ||
      (r.ds_destino || "").toLowerCase().includes(term) ||
      (r.veiculo?.ds_modelo || "").toLowerCase().includes(term) ||
      (r.ordem_servico?.nu_chamado || "").toLowerCase().includes(term)
    );
  });

  function notify(type: "success" | "error", message: string) {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  }

  const calcKm = (r: Rota) => {
    // Para rotas manuais com KM inicial/final
    if (r.nu_km_final !== null && r.nu_km_inicial !== null) {
      const diff = Number(r.nu_km_final) - Number(r.nu_km_inicial);
      return diff > 0 ? diff : 0;
    }
    // Para intervenções automáticas (registradas via tb_intervencao)
    if (r.nu_deslocamento !== null && r.nu_deslocamento !== undefined) {
      return Number(r.nu_deslocamento);
    }
    return 0;
  };

  const calcCusto = (r: Rota) => {
    const km = calcKm(r);
    if (km <= 0 || !precoGasolina) return 0;
    
    // Tenta pegar o consumo do veículo da rota, ou fallback padrão (Fox = 9.6)
    const consumo = r.veiculo?.nu_consumo ? parseFloat(r.veiculo.nu_consumo) : 9.6;
    
    if (consumo <= 0) return 0;
    return (km / consumo) * precoGasolina;
  };

  const totalKm = filtered.reduce((acc, r) => acc + calcKm(r), 0);
  const totalCusto = filtered.reduce((acc, r) => acc + calcCusto(r), 0);
  const totalGeral = totalCusto + (totalKm * ajudaCustoPorKm);

  async function handleDelete(id: number) {
    if (!confirm("Excluir este deslocamento?")) return;
    setProcessingId(id);
    const res = await deleteRota(id);
    setProcessingId(null);
    if (res.success) {
      notify("success", "Excluído.");
      startTransition(() => router.refresh());
    } else {
      notify("error", (res as any).error || "Erro");
    }
  }

  function openCreate() {
    setEditingId(null);
    setFormData({ ...defaultForm, dt_rota: new Date().toISOString().split("T")[0] });
    setModalOpen(true);
  }

  function openEdit(r: Rota) {
    if (r.isIntervencao) {
      notify("error", "Registros de intervenção automática não podem ser editados aqui. Use a tela da O.S.");
      return;
    }
    setEditingId(r.co_seq_rota);
    setFormData({
      co_funcionario: r.co_funcionario?.toString() || "",
      co_veiculo: r.co_veiculo?.toString() || "",
      co_cliente: r.co_cliente?.toString() || "",
      co_ordem_servico: r.co_ordem_servico?.toString() || "",
      dt_rota: r.dt_rota ? new Date(r.dt_rota).toISOString().split("T")[0] : "",
      nu_km_inicial: r.nu_km_inicial?.toString() || "",
      nu_km_final: r.nu_km_final?.toString() || "",
      ds_destino: r.ds_destino || "",
      ds_rota: r.ds_rota || "",
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProcessingId(-1);
    const fd = new FormData();
    Object.entries(formData).forEach(([k, v]) => fd.append(k, v));

    const res = editingId ? await updateRota(editingId, fd) : await createRota(fd);
    setProcessingId(null);
    if (res.success) {
      notify("success", editingId ? "Atualizado!" : "Registrado!");
      setModalOpen(false);
      startTransition(() => router.refresh());
    } else {
      notify("error", `Erro: ${(res as any).error}`);
    }
  }

  const selectedVeiculo = formData.co_veiculo ? veiculos.find(v => v.co_seq_veiculo === parseInt(formData.co_veiculo)) : null;

  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen">
      <div className="max-w-[1200px] mx-auto space-y-6">

        {feedback && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right fade-in duration-300 ${feedback.type === "success" ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200" : "bg-red-950/90 border-red-700/50 text-red-200"}`}>
            <AlertCircle className="w-5 h-5 opacity-80" />
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <Navigation className="w-7 h-7 text-emerald-400" />
              Rotas & Deslocamentos
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Registre os deslocamentos realizados pela equipe.
              {precoGasolina > 0 && <span className="text-amber-400 ml-2">⛽ Gasolina: R$ {precoGasolina.toFixed(2)}/L</span>}
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input type="text" placeholder="Pesquisar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:ring-1 focus:ring-emerald-500/50 outline-none" />
            </div>
            <button onClick={openCreate} className="flex items-center justify-center gap-2 px-5 py-2 w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-sm font-medium rounded-lg text-white transition-all whitespace-nowrap">
              <Plus className="w-4 h-4" /> Novo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-4">
            <p className="text-[10px] font-bold text-neutral-500 uppercase">Registros</p>
            <p className="text-2xl font-bold text-white mt-1">{filtered.length}</p>
          </div>
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-4">
            <p className="text-[10px] font-bold text-neutral-500 uppercase">KM Total</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1">{totalKm.toLocaleString("pt-BR")}</p>
          </div>
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-neutral-500 uppercase">Preço Gasolina</p>
              {!editingGas && (
                <button onClick={() => { setGasInput(precoGasolina.toFixed(2).replace(".", ",")); setEditingGas(true); }} className="p-1 hover:text-amber-400 text-neutral-500 transition-colors">
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingGas ? (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-neutral-400 text-sm">R$</span>
                <input
                  autoFocus
                  value={gasInput}
                  onChange={e => setGasInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') confirmGas(); if (e.key === 'Escape') setEditingGas(false); }}
                  className="w-20 bg-neutral-800 border border-neutral-700 rounded px-1.5 py-0.5 text-sm text-white outline-none"
                />
                <button onClick={confirmGas} className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"><Check className="w-3.5 h-3.5" /></button>
                <button onClick={() => setEditingGas(false)} className="p-1 text-red-400 hover:bg-red-500/10 rounded"><X className="w-3.5 h-3.5" /></button>
              </div>
            ) : (
              <p className="text-2xl font-bold text-amber-500 mt-1">
                R$ {precoGasolina.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                {ultimaGasolina?.dt_gasolina && <span className="text-[9px] text-neutral-500 font-normal block">Em: {new Date(ultimaGasolina.dt_gasolina).toLocaleDateString("pt-BR")}</span>}
              </p>
            )}
          </div>
          <div className="bg-[#09090b] border border-emerald-800/30 rounded-xl p-4 shadow-lg shadow-emerald-950/20">
            <p className="text-[10px] font-bold text-emerald-400 uppercase">Total da Rota (Geral)</p>
            <p className="text-2xl font-bold text-emerald-300 mt-1">R$ {totalGeral.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
            <p className="text-[10px] text-emerald-500/60 mt-0.5">Combustível + Ajuda de Custo</p>
          </div>
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold text-neutral-500 uppercase">Ajuda de Custo/km</p>
              {!editingAjuda && (
                <button onClick={() => { setAjudaInput(ajudaCustoPorKm.toFixed(2).replace(".", ",")); setEditingAjuda(true); }} className="p-1 hover:text-emerald-400 text-neutral-500 transition-colors">
                  <Edit2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {editingAjuda ? (
              <div className="flex items-center gap-1 mt-1">
                <span className="text-neutral-400 text-sm">R$</span>
                <input
                  autoFocus
                  value={ajudaInput}
                  onChange={e => setAjudaInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") confirmAjuda(); if (e.key === "Escape") setEditingAjuda(false); }}
                  className="w-20 bg-neutral-800 border border-emerald-600 rounded px-2 py-0.5 text-white text-sm outline-none"
                />
                <button onClick={confirmAjuda} className="p-1 text-emerald-400 hover:text-emerald-300"><Check className="w-3 h-3" /></button>
                <button onClick={() => setEditingAjuda(false)} className="p-1 text-neutral-500 hover:text-red-400"><X className="w-3 h-3" /></button>
              </div>
            ) : (
              <p className="text-2xl font-bold text-green-400 mt-1">R$ {ajudaCustoPorKm.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
            )}
          </div>
        </div>

        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-neutral-400 text-xs border-b border-neutral-700/50 bg-neutral-900 uppercase tracking-wider">
                  <th className="p-4">Data</th>
                  <th className="p-4">Funcionário</th>
                  <th className="p-4">Vínculo</th>
                  <th className="p-4">Destino</th>
                  <th className="p-4">KM</th>
                  <th className="p-4">Combustível</th>
                  <th className="p-4">Valor Total</th>
                  <th className="p-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-700/30">
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="p-10 text-center text-neutral-500 text-sm">Nenhum deslocamento registrado.</td></tr>
                ) : filtered.map((r) => {
                  const km = calcKm(r);
                  const custo = calcCusto(r);
                  return (
                  <tr key={r.co_seq_rota} className="hover:bg-neutral-800/40 transition-colors group">
                    <td className="p-4 font-mono text-xs text-neutral-300">
                      {r.dt_rota ? new Date(r.dt_rota).toLocaleDateString("pt-BR") : "—"}
                      {r.isIntervencao && <span className="block text-[8px] text-amber-500 font-bold uppercase mt-1">Automático</span>}
                    </td>
                    <td className="p-4 text-sm font-semibold text-white group-hover:text-emerald-400 transition-colors">
                      {r.funcionario?.pessoa?.no_pessoa || "—"}
                    </td>
                    <td className="p-4 text-xs text-neutral-400">
                      <div className="flex flex-col gap-1">
                        {r.ordem_servico && (
                          <Link href={`/chamados/${r.ordem_servico.co_seq_ordem_servico}`} className="text-emerald-400 hover:underline flex items-center gap-1 font-bold">
                            #{r.ordem_servico.nu_chamado}
                          </Link>
                        )}
                        {r.veiculo && (
                          <span className="flex items-center gap-1 opacity-70 italic">
                            {r.veiculo.ds_modelo}
                          </span>
                        )}
                        {!r.ordem_servico && !r.veiculo && <span className="text-neutral-600">—</span>}
                      </div>
                    </td>
                    <td className="p-4 text-sm text-neutral-300 max-w-[180px] truncate">{r.ds_destino || r.cliente?.no_razao_social || "—"}</td>
                    <td className="p-4">{km > 0 ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{km} KM</span> : <span className="text-neutral-500">0</span>}</td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-amber-500">{custo > 0 ? `R$ ${custo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "—"}</span>
                        {custo > 0 && <span className="text-[9px] text-neutral-500">Litragem: {(km / (r.veiculo?.nu_consumo ? parseFloat(r.veiculo.nu_consumo) : 9.6)).toFixed(2)}L</span>}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-black text-emerald-400">R$ {(custo + (km * ajudaCustoPorKm)).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                        <span className="text-[9px] text-neutral-500">Reembolso: R$ {(km * ajudaCustoPorKm).toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                        {!r.isIntervencao && (
                          <>
                            <button onClick={() => openEdit(r)} className="p-2 hover:bg-amber-400/10 text-neutral-400 hover:text-amber-400 rounded-lg"><Pencil className="w-4 h-4" /></button>
                            <button onClick={() => handleDelete(r.co_seq_rota)} disabled={processingId === r.co_seq_rota} className="p-2 hover:bg-red-400/10 text-neutral-400 hover:text-red-400 rounded-lg disabled:opacity-50">
                              {processingId === r.co_seq_rota ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                            </button>
                          </>
                        )}
                        {r.isIntervencao && <AlertCircle className="w-4 h-4 text-amber-600/50" title="Registro Automático" />}
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {modalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-neutral-900 border border-neutral-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
              <form onSubmit={handleSubmit}>
                <div className="p-5 border-b border-neutral-800 flex justify-between items-center bg-neutral-950/50 sticky top-0 z-10">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Navigation className="text-emerald-400 w-5 h-5" />
                    {editingId ? "Editar" : "Novo"} Deslocamento
                  </h3>
                  <button type="button" onClick={() => setModalOpen(false)} className="text-neutral-500 hover:text-white"><X className="w-5 h-5" /></button>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-neutral-400 uppercase">Funcionário *</label>
                    <select value={formData.co_funcionario} onChange={e => setFormData({ ...formData, co_funcionario: e.target.value })} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" required>
                      <option value="">Selecione...</option>
                      {funcionarios.map(f => <option key={f.co_seq_funcionario} value={f.co_seq_funcionario}>{f.pessoa?.no_pessoa}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-amber-400/80 uppercase flex items-center gap-1"><Car className="w-3 h-3" /> Veículo *</label>
                    <select value={formData.co_veiculo} onChange={e => setFormData({ ...formData, co_veiculo: e.target.value })} className="w-full bg-neutral-950 border border-amber-700/30 rounded px-3 py-2 text-white outline-none mt-1 focus:border-amber-500" required>
                      <option value="">Selecione o veículo...</option>
                      {veiculos.map(v => <option key={v.co_seq_veiculo} value={v.co_seq_veiculo}>{v.ds_marca} {v.ds_modelo} ({v.nu_consumo} km/l)</option>)}
                    </select>
                    {selectedVeiculo && (
                      <p className="text-[10px] text-amber-400 mt-1">⛽ Consumo: {selectedVeiculo.nu_consumo} km/l</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-neutral-400 uppercase">Data *</label>
                      <input type="date" value={formData.dt_rota} onChange={e => setFormData({ ...formData, dt_rota: e.target.value })} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" required />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-emerald-400 uppercase">Vincular a O.S.</label>
                      <select value={formData.co_ordem_servico} onChange={e => setFormData({ ...formData, co_ordem_servico: e.target.value })} className="w-full bg-neutral-950 border border-emerald-900 rounded px-3 py-2 text-white outline-none mt-1 focus:border-emerald-500 text-xs">
                        <option value="">Nenhuma</option>
                        {ordensServico.map(os => <option key={os.co_seq_ordem_servico} value={os.co_seq_ordem_servico}>#{os.nu_chamado} - {os.cliente?.no_razao_social || "Sem Cliente"}</option>)}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-neutral-400 uppercase">Cliente (Opcional)</label>
                    <select value={formData.co_cliente} onChange={e => setFormData({ ...formData, co_cliente: e.target.value })} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1">
                      <option value="">Selecione se não vinculado à O.S.</option>
                      {clientes.map(c => <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>{c.no_razao_social}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-neutral-400 uppercase">Destino</label>
                    <input value={formData.ds_destino} onChange={e => setFormData({ ...formData, ds_destino: e.target.value })} placeholder="Ex: Taguatinga Sul" className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-emerald-400/70 uppercase">KM Inicial</label>
                      <input type="number" value={formData.nu_km_inicial} onChange={e => setFormData({ ...formData, nu_km_inicial: e.target.value })} className="w-full bg-neutral-950 border border-emerald-700/30 rounded px-3 py-2 text-white outline-none mt-1 focus:border-emerald-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-emerald-400/70 uppercase">KM Final</label>
                      <input type="number" value={formData.nu_km_final} onChange={e => setFormData({ ...formData, nu_km_final: e.target.value })} className="w-full bg-neutral-950 border border-emerald-700/30 rounded px-3 py-2 text-white outline-none mt-1 focus:border-emerald-500" />
                    </div>
                  </div>

                  {formData.nu_km_inicial && formData.nu_km_final && (
                    <div className="bg-emerald-950/30 border border-emerald-700/20 rounded-lg p-3 text-center space-y-1">
                      <p className="text-emerald-400 text-lg font-bold">
                        {Math.max(0, parseInt(formData.nu_km_final) - parseInt(formData.nu_km_inicial))} KM
                      </p>
                      {precoGasolina > 0 && selectedVeiculo?.nu_consumo && (
                        <p className="text-amber-400 text-sm font-semibold">
                          ⛽ Combustível: R$ {((Math.max(0, parseInt(formData.nu_km_final) - parseInt(formData.nu_km_inicial)) / parseFloat(selectedVeiculo.nu_consumo)) * precoGasolina).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      )}
                      {ajudaCustoPorKm > 0 && (
                        <p className="text-green-400 text-sm font-semibold">
                          Ajuda de Custo: R$ {(Math.max(0, parseInt(formData.nu_km_final) - parseInt(formData.nu_km_inicial)) * ajudaCustoPorKm).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="text-xs font-semibold text-neutral-400 uppercase">Observação</label>
                    <input value={formData.ds_rota} onChange={e => setFormData({ ...formData, ds_rota: e.target.value })} className="w-full bg-neutral-950 border border-neutral-700 rounded px-3 py-2 text-white outline-none mt-1" />
                  </div>
                </div>

                <div className="p-5 border-t border-neutral-800 flex justify-end gap-3 bg-neutral-950/50 sticky bottom-0">
                  <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 bg-neutral-800 text-white rounded">Cancelar</button>
                  <button type="submit" disabled={processingId === -1} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded flex items-center gap-2">
                    {processingId === -1 ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Salvar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

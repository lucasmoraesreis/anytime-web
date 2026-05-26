"use client";

import { useState, useMemo } from "react";
import {
  Search, ClipboardList, Calendar, Filter, FileDown,
  CheckCircle2, AlertTriangle, FileText, X
} from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { generateReportPDF } from "@/lib/pdf-service";

interface OsItem {
  id: number;
  co_seq_ordem_servico: number;
  nu_chamado: string;
  st_resolvido: string;
  dt_inicio: string;
  ds_problema: string | null;
  ds_sugestao: string | null;
  no_razao_social: string;
  no_pessoa_tecnico: string;
  ds_tipo_servico: string;
  ds_intervencao?: string;
  tp_ordem?: string;
}

interface Props {
  ordens: OsItem[];
  tecnicos: any[];
  titulo: string;
  descricao: string;
  modo: "abertas" | "fechadas" | "todas" | "preenchidas";
}

export function OsListClient({ ordens, tecnicos, titulo, descricao, modo }: Props) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Advanced filters — staging (pending) values
  const [showFilters, setShowFilters] = useState(false);
  const [filterDataInicio, setFilterDataInicio] = useState("");
  const [filterDataFim, setFilterDataFim] = useState("");
  const [filterCliente, setFilterCliente] = useState("");
  const [filterTecnico, setFilterTecnico] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Applied filters — only used in the actual filtering logic
  const [applied, setApplied] = useState({
    dataInicio: "", dataFim: "", cliente: "", tecnico: "", status: "", tp_ordem: ""
  });

  function applyFilters() {
    setApplied({
      dataInicio: filterDataInicio,
      dataFim: filterDataFim,
      cliente: filterCliente,
      tecnico: filterTecnico,
      status: filterStatus,
      tp_ordem: (document.getElementById("filter_tp_ordem") as HTMLSelectElement)?.value || "",
    });
  }

  // Extract unique clients and technicians for dropdowns
  const uniqueClientes = useMemo(() => {
    const set = new Set<string>();
    ordens.forEach(os => { if (os.no_razao_social) set.add(os.no_razao_social); });
    return Array.from(set).sort();
  }, [ordens]);

  const uniqueTecnicos = useMemo(() => {
    const set = new Set<string>();
    ordens.forEach(os => { if (os.no_pessoa_tecnico) set.add(os.no_pessoa_tecnico); });
    return Array.from(set).sort();
  }, [ordens]);

  const filtered = useMemo(() => {
    return ordens.filter(os => {
      // Text search (instant)
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
          os.nu_chamado?.toLowerCase().includes(q) ||
          os.no_razao_social?.toLowerCase().includes(q) ||
          os.ds_problema?.toLowerCase().includes(q) ||
          os.no_pessoa_tecnico?.toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      // Date filter (applied)
      if (applied.dataInicio && os.dt_inicio && os.dt_inicio !== '---') {
        if (os.dt_inicio < applied.dataInicio) return false;
      }
      if (applied.dataFim && os.dt_inicio && os.dt_inicio !== '---') {
        if (os.dt_inicio > applied.dataFim) return false;
      }

      // Client filter (applied)
      if (applied.cliente && os.no_razao_social !== applied.cliente) return false;

      // Technician filter (applied)
      if (applied.tecnico && os.no_pessoa_tecnico !== applied.tecnico) return false;

      // Status filter (applied)
      if (applied.status && os.st_resolvido !== applied.status) return false;
      
      // Type filter (Translado vs Atendimento)
      if (applied.tp_ordem && os.tp_ordem !== applied.tp_ordem) return false;


      return true;
    });
  }, [ordens, searchTerm, applied]);

  const hasActiveFilters = applied.dataInicio || applied.dataFim || applied.cliente || applied.tecnico || applied.status;

  function clearFilters() {
    setFilterDataInicio("");
    setFilterDataFim("");
    setFilterCliente("");
    setFilterTecnico("");
    setFilterStatus("");
    setApplied({ dataInicio: "", dataFim: "", cliente: "", tecnico: "", status: "", tp_ordem: "" });
  }

  async function handleGeneratePDF() {
    setGeneratingPdf(true);
    try {
      const activeFilters: { label: string; value: string }[] = [];
      if (filterDataInicio || filterDataFim) {
        const de = filterDataInicio ? new Date(filterDataInicio + "T00:00:00").toLocaleDateString("pt-BR") : "—";
        const ate = filterDataFim ? new Date(filterDataFim + "T00:00:00").toLocaleDateString("pt-BR") : "—";
        activeFilters.push({ label: "Período", value: `${de} a ${ate}` });
      }
      if (filterCliente) activeFilters.push({ label: "Cliente", value: filterCliente });
      if (filterTecnico) activeFilters.push({ label: "Técnico", value: filterTecnico });

      const statusLabel = (s: string) =>
        s === "S" ? "Resolvido" : s === "N" ? "Aberto" : s === "E" ? "Em Análise" : s;

      const totalAberto = filtered.filter(o => o.st_resolvido === "N").length;
      const totalResolvido = filtered.filter(o => o.st_resolvido === "S").length;
      const totalAnalise = filtered.filter(o => o.st_resolvido === "E").length;

      await generateReportPDF({
        title: titulo,
        filename: `relatorio_atendimentos_${new Date().toISOString().split("T")[0]}.pdf`,
        orientation: isTodas ? "l" : "p",
        filters: activeFilters.length > 0 ? activeFilters : undefined,
        summary: [
          { label: "Total", value: String(filtered.length) },
          { label: "Abertas", value: String(totalAberto) },
          { label: "Em Análise", value: String(totalAnalise) },
          { label: "Resolvidas", value: String(totalResolvido) },
        ],
        tableHead: [isTodas
          ? ["Nº O.S.", "Cliente", "Técnico", "Tipo", "Problema", "Intervenção", "Data", "Status"]
          : ["Nº O.S.", "Cliente", "Técnico", "Tipo", "Problema", "Data", "Status"]
        ],
        tableBody: filtered.map(os => {
          const base = [
            `#${os.nu_chamado}`,
            os.no_razao_social,
            os.no_pessoa_tecnico,
            os.tp_ordem === 'T' ? 'Translado' : 'Atendimento',
            (os.ds_problema || "—").substring(0, 50),
          ];
          if (isTodas) {
            base.push((os.ds_intervencao || "—").substring(0, 80));
          }
          base.push(os.dt_inicio, statusLabel(os.st_resolvido));
          return base;
        }),
      });

      setFeedback({ type: "success", message: "PDF gerado com sucesso!" });
    } catch (e: any) {
      setFeedback({ type: "error", message: `Erro ao gerar PDF: ${e.message}` });
    }
    setGeneratingPdf(false);
    setTimeout(() => setFeedback(null), 4000);
  }

  const isAbertas = modo === "abertas";
  const isTodas = modo === "todas";
  const isPreenchidas = modo === "preenchidas";

  return (
    <div className="min-h-screen bg-[#09090b] text-neutral-100 p-6 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Feedback Toast */}
        {feedback && (
          <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right ${
            feedback.type === "success"
              ? "bg-emerald-950/90 border-emerald-700/50 text-emerald-200"
              : "bg-red-950/90 border-red-700/50 text-red-200"
          }`}>
            {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-red-400" />}
            <span className="text-sm font-medium">{feedback.message}</span>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <Link href="/dashboard" className="text-neutral-500 hover:text-white transition-colors text-sm">&larr; Voltar</Link>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
                {isAbertas
                  ? <AlertTriangle className="w-7 h-7 text-amber-400" />
                  : isPreenchidas
                  ? <CheckCircle2 className="w-7 h-7 text-cyan-400" />
                  : isTodas
                  ? <ClipboardList className="w-7 h-7 text-indigo-400" />
                  : <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                }
                {titulo}
              </h1>
              <span className="text-xs font-mono text-neutral-500 bg-neutral-800/70 px-2 py-0.5 rounded-md">
                {filtered.length} registros
              </span>
            </div>
            <p className="text-neutral-500 text-sm ml-11">{descricao}</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            {/* PDF Button */}
            <button
              onClick={handleGeneratePDF}
              disabled={generatingPdf || filtered.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold rounded-xl text-white transition-all shadow-lg shadow-emerald-600/20"
            >
              <FileDown className="w-4 h-4" />
              {generatingPdf ? "Gerando..." : "Gerar PDF"}
            </button>
            <Link
              href="/chamados/abrir"
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold rounded-xl text-white transition-all shadow-lg shadow-indigo-600/20"
            >
              + Nova O.S.
            </Link>
          </div>
        </div>

        {/* Search + Filter Toggle */}
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por número, cliente, técnico ou problema..."
              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-9 pr-4 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all border ${
              showFilters || hasActiveFilters
                ? "bg-indigo-600/20 border-indigo-500/40 text-indigo-300"
                : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700"
            }`}
          >
            <Filter className="w-4 h-4" />
            Filtros
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            )}
          </button>
        </div>

        {/* Advanced Filters Panel */}
        {showFilters && (
          <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 fade-in duration-200">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                <Filter className="w-4 h-4 text-indigo-400" />
                Filtros Avançados
              </h3>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors">
                  <X className="w-3 h-3" /> Limpar Filtros
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Date From */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Data Início
                </label>
                <input
                  type="date"
                  value={filterDataInicio}
                  onChange={e => setFilterDataInicio(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none transition-all"
                />
              </div>

              {/* Date To */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Data Fim
                </label>
                <input
                  type="date"
                  value={filterDataFim}
                  onChange={e => setFilterDataFim(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none transition-all"
                />
              </div>

              {/* Client Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                  Cliente
                </label>
                <select
                  value={filterCliente}
                  onChange={e => setFilterCliente(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none transition-all appearance-none"
                >
                  <option value="">Todos os Clientes</option>
                  {uniqueClientes.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Technician Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                  Funcionário / Técnico
                </label>
                <select
                  value={filterTecnico}
                  onChange={e => setFilterTecnico(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none transition-all appearance-none"
                >
                  <option value="">Todos os Técnicos</option>
                  {uniqueTecnicos.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                  Status
                </label>
                <select
                  value={filterStatus}
                  onChange={e => setFilterStatus(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none transition-all appearance-none"
                >
                  <option value="">Todos os Status</option>
                  <option value="N">Aberto</option>
                  <option value="S">Resolvido</option>
                  <option value="E">Em Análise</option>
                </select>
              </div>

              {/* Type Filter */}
              <div className="space-y-1.5">
                <label className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">
                  Tipo de OS
                </label>
                <select
                  id="filter_tp_ordem"
                  className="w-full bg-neutral-950 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500/50 outline-none transition-all appearance-none"
                >
                  <option value="">Ambos</option>
                  <option value="A">Atendimento</option>
                  <option value="T">Translado</option>
                </select>
              </div>
            </div>

            {/* Apply Button */}
            <div className="flex justify-end gap-3 pt-2 border-t border-neutral-800">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-xs font-semibold text-neutral-400 hover:text-white rounded-lg border border-neutral-700 hover:border-neutral-600 transition-all"
              >
                Limpar
              </button>
              <button
                onClick={applyFilters}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all shadow-lg shadow-indigo-600/20 uppercase tracking-wider"
              >
                Aplicar Filtro
              </button>
            </div>
          </div>
        )}

        {/* Active Filter Tags */}
        {hasActiveFilters && !showFilters && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-neutral-500 uppercase tracking-wider font-bold">Filtros:</span>
            {applied.dataInicio && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs">
                De: {new Date(applied.dataInicio + "T00:00:00").toLocaleDateString("pt-BR")}
                <button onClick={() => { setFilterDataInicio(""); setApplied(p => ({ ...p, dataInicio: "" })); }} className="hover:text-white"><X className="w-3 h-3" /></button>
              </span>
            )}
            {applied.dataFim && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs">
                Até: {new Date(applied.dataFim + "T00:00:00").toLocaleDateString("pt-BR")}
                <button onClick={() => { setFilterDataFim(""); setApplied(p => ({ ...p, dataFim: "" })); }} className="hover:text-white"><X className="w-3 h-3" /></button>
              </span>
            )}
            {applied.cliente && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs">
                {applied.cliente}
                <button onClick={() => { setFilterCliente(""); setApplied(p => ({ ...p, cliente: "" })); }} className="hover:text-white"><X className="w-3 h-3" /></button>
              </span>
            )}
            {applied.tecnico && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs">
                {applied.tecnico}
                <button onClick={() => { setFilterTecnico(""); setApplied(p => ({ ...p, tecnico: "" })); }} className="hover:text-white"><X className="w-3 h-3" /></button>
              </span>
            )}
            {applied.status && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs">
                {applied.status === "N" ? "Aberto" : applied.status === "S" ? "Resolvido" : "Em Análise"}
                <button onClick={() => { setFilterStatus(""); setApplied(p => ({ ...p, status: "" })); }} className="hover:text-white"><X className="w-3 h-3" /></button>
              </span>
            )}
          </div>
        )}

        {/* Table */}
        <div className="rounded-xl border border-neutral-800 overflow-hidden bg-neutral-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-900 border-b border-neutral-800">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Nº O.S.</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Cliente</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Técnico</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Problema</th>
                  {isTodas && <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Intervenção</th>}
                  <th className="px-4 py-3 text-left text-xs font-semibold text-neutral-400 uppercase tracking-wider">Data Abertura</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-neutral-400 uppercase tracking-wider w-24">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                {filtered.map(os => {
                  return (
                    <tr 
                      key={os.co_seq_ordem_servico} 
                      onClick={() => router.push(`/chamados/${os.co_seq_ordem_servico}`)}
                      className="hover:bg-neutral-800/60 transition-colors cursor-pointer group border-b border-neutral-800/50"
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono text-indigo-400 font-semibold text-xs">
                          #{os.nu_chamado}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white text-sm">{os.no_razao_social}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-neutral-400 text-xs">{os.no_pessoa_tecnico}</span>
                      </td>
                      <td className="px-4 py-3">
                        {os.tp_ordem === 'T' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            Translado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                            Serviço
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <p className="text-neutral-300 text-xs truncate" title={os.ds_problema || ""}>{os.ds_problema || "—"}</p>
                      </td>
                      {isTodas && (
                        <td className="px-4 py-3 max-w-[250px]">
                          <p className="text-cyan-300/80 text-xs truncate" title={(os as any).ds_intervencao || "—"}>{(os as any).ds_intervencao || "—"}</p>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Calendar className="w-3 h-3 text-neutral-500"/>
                          <span className="text-neutral-400 font-mono">{os.dt_inicio}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold border ${
                          os.st_resolvido === "S" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                          os.st_resolvido === "N" ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                                  : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        }`}>
                          {os.st_resolvido === "S" ? "Resolvido" : os.st_resolvido === "N" ? "Aberto" : "Em Análise"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <FileText className="w-4 h-4 text-neutral-500" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={isTodas ? 8 : 7} className="py-16 text-center">
                      <ClipboardList className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
                      <p className="text-neutral-500 text-sm">
                        {searchTerm || hasActiveFilters ? "Nenhuma O.S. encontrada com os filtros aplicados." : `Nenhuma O.S. ${isAbertas ? "em aberto" : isPreenchidas ? "preenchida" : isTodas ? "" : "fechada"} encontrada.`}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="text-xs text-neutral-600">
          Exibindo {filtered.length} de {ordens.length} O.S. {isAbertas ? "em aberto" : isPreenchidas ? "preenchidas" : isTodas ? "" : "fechadas"}
        </div>
      </div>
    </div>
  );
}

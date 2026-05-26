"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { 
  BarChart3, 
  FileText, 
  Filter, 
  Printer, 
  Users, 
  AlertCircle, 
  Calendar,
  Search,
  Download,
  ChevronDown,
  LayoutGrid,
  List,
  MapPin,
  Car,
  Fuel,
  TrendingDown
} from "lucide-react";
import { getRelatorioGeral, getClientes, getFuncionarios, getCategorias } from "@/app/actions/system.actions";
import { getRotasReport, setGasolinaPrice } from "@/app/actions/rota.actions";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { generateReportPDF } from "@/lib/pdf-service";

interface RelatorioGeralClientProps {
  initialData: any;
  clientes: any[];
  tecnicos: any[];
  categorias: any[];
  initialRotas?: any[];
  ultimaGasolina?: any;
}

type ReportMode = "completo" | "desempenho" | "clientes" | "problemas" | "km";

export function RelatorioGeralClient({ 
  initialData, 
  clientes, 
  tecnicos, 
  categorias,
  initialRotas = [],
  ultimaGasolina = null
}: RelatorioGeralClientProps) {
  const searchParams = useSearchParams();
  const searchMode = searchParams.get("mode") as ReportMode;
  
  const [data, setData] = useState(initialData);
  const [rotas, setRotas] = useState(initialRotas);
  const [precoGasolina, setPrecoGasolina] = useState(ultimaGasolina?.nu_valor ? parseFloat(ultimaGasolina.nu_valor) : 0);
  const [editingGas, setEditingGas] = useState(false);
  const [gasInput, setGasInput] = useState(precoGasolina.toFixed(2).replace(".", ","));
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfStatus, setPdfStatus] = useState("");
  const [mode, setMode] = useState<ReportMode>(searchMode || "completo");

  // Max rows to include in PDF to avoid freezing the browser
  const PDF_MAX_ROWS = 2000;
  
  // Filters
  const [filters, setFilters] = useState({
    status: "all",
    dataInicio: "",
    dataFim: "",
    techId: "",
    clienteId: "",
    categoriaId: "",
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = async () => {
    setLoading(true);
    try {
      if (mode === "km") {
        const res = await getRotasReport({
          co_funcionario: filters.techId ? parseInt(filters.techId) : undefined,
          dataInicio: filters.dataInicio || undefined,
          dataFim: filters.dataFim || undefined,
        });
        if (res.success) {
          setRotas(res.data);
        }
      } else {
        const res = await getRelatorioGeral({
          status: filters.status === "all" ? undefined : (filters.status as any),
          dataInicio: filters.dataInicio || undefined,
          dataFim: filters.dataFim || undefined,
          techId: filters.techId ? parseInt(filters.techId) : undefined,
          clienteId: filters.clienteId ? parseInt(filters.clienteId) : undefined,
          categoriaId: filters.categoriaId ? parseInt(filters.categoriaId) : undefined,
        });
        if (res.success) {
          setData(res);
        }
      }
    } catch (error) {
      console.error("Filter error:", error);
    } finally {
      setLoading(false);
    }
  };

  async function handleUpdateGas() {
    const val = parseFloat(gasInput.replace(",", "."));
    if (isNaN(val) || val <= 0) return setEditingGas(false);
    
    setLoading(true);
    const res = await setGasolinaPrice(val);
    setLoading(false);
    
    if (res.success) {
      setPrecoGasolina(val);
      setEditingGas(false);
    } else {
      alert("Erro ao atualizar preço.");
    }
  }

  // Switch mode based on search param
  useEffect(() => {
    if (searchMode && searchMode !== mode) {
      setMode(searchMode);
    }
  }, [searchMode]);

  const handlePrint = async () => {
    if (pdfLoading) return;
    setPdfLoading(true);
    setPdfStatus("Preparando dados...");

    // Yield to browser to render the loading state before heavy work
    await new Promise<void>((resolve) => setTimeout(resolve, 60));

    try {
      let title = "Relatorio Geral de Atendimentos";
      let tableHead = [["ID", "Data", "Cliente", "Tecnico", "Problema", "Status"]];
      let tableBody: any[] = [];
      let tableFoot: any[][] | undefined = undefined;

      if (mode === "completo") {
        // Limit rows to avoid freezing — warn user if truncating
        const source = data.data.slice(0, PDF_MAX_ROWS);
        const truncated = data.data.length > PDF_MAX_ROWS;

        tableBody = source.map((o: any) => [
          o.nu_chamado,
          format(new Date(o.dt_inicio), "dd/MM/yyyy"),
          (o.cliente?.no_razao_social || o.cliente_pf?.no_pessoa || "N/A").substring(0, 35),
          (o.tecnico?.pessoa?.no_pessoa || "N/A").substring(0, 25),
          (o.ds_problema || "").substring(0, 40) + ((o.ds_problema?.length ?? 0) > 40 ? "..." : ""),
          o.st_resolvido === "S" ? "RESOLVIDO" : o.st_resolvido === "E" ? "EM ANALISE" : "ABERTO",
        ]);

        if (truncated) {
          title = `Relatorio Geral (primeiros ${PDF_MAX_ROWS.toLocaleString("pt-BR")} de ${data.data.length.toLocaleString("pt-BR")} registros)`;
        }
      } else if (mode === "desempenho") {
        title = "Relatorio de Desempenho de Tecnicos";
        tableHead = [["Tecnico", "Atendimentos"]];
        tableBody = data.summary.desempenhoTecnicos.map((t: any) => [t.nome, String(t.quantidade)]);
      } else if (mode === "problemas") {
        title = "Relatorio de Problemas Frequentes";
        tableHead = [["Categoria", "Ocorrencias"]];
        tableBody = data.summary.problemasFrequentes.map((p: any) => [p.nome, String(p.quantidade)]);
      } else if (mode === "clientes") {
        title = "Metricas por Cliente";
        tableHead = [["Cliente", "Total OS", "Resolvidas", "Em Aberto", "Eficiencia"]];
        const clienteMap: Record<string, { nome: string; total: number; resolvidos: number; emAberto: number }> = {};
        (data.data as any[]).forEach((o: any) => {
          const nome = (o.cliente?.no_razao_social || o.cliente_pf?.no_pessoa || "Desconhecido").substring(0, 40);
          if (!clienteMap[nome]) clienteMap[nome] = { nome, total: 0, resolvidos: 0, emAberto: 0 };
          clienteMap[nome].total++;
          if (o.st_resolvido === "S") clienteMap[nome].resolvidos++;
          else clienteMap[nome].emAberto++;
        });
        tableBody = Object.values(clienteMap)
          .sort((a, b) => b.total - a.total)
          .slice(0, PDF_MAX_ROWS)
          .map((c) => [
            c.nome,
            String(c.total),
            String(c.resolvidos),
            String(c.emAberto),
            `${Math.round((c.resolvidos / c.total) * 100)}%`,
          ]);
      } else if (mode === "km") {
        title = "Relatorio de Deslocamento e Reembolso KM";
        tableHead = [["Data", "Funcionario", "Destino", "KM", "Combustivel", "Reembolso KM", "Total"]];

        let tKm = 0, tCusto = 0, tReembolso = 0;
        tableBody = rotas.slice(0, PDF_MAX_ROWS).map((r: any) => {
          // Lógica unificada de KM
          let km = 0;
          if (r.nu_km_final !== null && r.nu_km_inicial !== null) {
            km = Math.max(0, Number(r.nu_km_final) - Number(r.nu_km_inicial));
          } else if (r.nu_deslocamento !== null && r.nu_deslocamento !== undefined) {
            km = Number(r.nu_deslocamento);
          }

          // Lógica unificada de Custo
          const consumo = r.veiculo?.nu_consumo ? parseFloat(r.veiculo.nu_consumo) : 9.6;
          const custo = km > 0 && precoGasolina ? (km / consumo) * precoGasolina : 0;
          const reembolso = km * 1.2;
          
          tKm += km; tCusto += custo; tReembolso += reembolso;
          return [
            r.dt_rota ? format(new Date(r.dt_rota), "dd/MM/yyyy") : "-",
            r.funcionario?.pessoa?.no_pessoa || "-",
            (r.ordem_servico ? `O.S. ${r.ordem_servico.nu_chamado}` : r.ds_destino || r.cliente?.no_razao_social || "-").substring(0, 30),
            `${km} km`,
            `R$ ${custo.toFixed(2)}`,
            `R$ ${reembolso.toFixed(2)}`,
            `R$ ${(custo + reembolso).toFixed(2)}`,
          ];
        });
        tableFoot = [["", "", "TOTAIS:", `${tKm} km`, `R$ ${tCusto.toFixed(2)}`, `R$ ${tReembolso.toFixed(2)}`, `R$ ${(tCusto + tReembolso).toFixed(2)}`]];
      }

      setPdfStatus("Gerando PDF...");
      // Yield once more so browser can render the updated status
      await new Promise<void>((resolve) => setTimeout(resolve, 30));

      const docFilters: { label: string; value: string }[] = [];
      if (filters.dataInicio) docFilters.push({ label: "Inicio", value: format(new Date(filters.dataInicio), "dd/MM/yyyy") });
      if (filters.dataFim) docFilters.push({ label: "Termino", value: format(new Date(filters.dataFim), "dd/MM/yyyy") });

      await generateReportPDF({
        title,
        filename: `relatorio_${mode}_${format(new Date(), "yyyyMMdd")}.pdf`,
        filters: docFilters,
        summary: [
          { label: mode === "km" ? "Total KM" : "Registros no PDF", value: mode === "km" ? String(rotas.length) : String(tableBody.length) },
          { label: "Gerado em", value: format(new Date(), "dd/MM/yyyy HH:mm") },
        ],
        tableHead,
        tableBody,
        tableFoot,
        gasInfo: mode === "km" ? `Cotacao gasolina: R$ ${precoGasolina.toFixed(2)}/L` : undefined,
      });
    } catch (err) {
      console.error("PDF error:", err);
    } finally {
      setPdfLoading(false);
      setPdfStatus("");
    }
  };

  // KM Summary Logic
  const calcKmItem = (r: any) => {
    if (r.nu_km_final !== null && r.nu_km_inicial !== null) {
      const diff = Number(r.nu_km_final) - Number(r.nu_km_inicial);
      return diff > 0 ? diff : 0;
    }
    if (r.nu_deslocamento !== null && r.nu_deslocamento !== undefined) {
      return Number(r.nu_deslocamento);
    }
    return 0;
  };

  const calcTotalKm = () => rotas.reduce((acc, r) => acc + calcKmItem(r), 0);
  const calcTotalReembolso = () => calcTotalKm() * 1.20;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight flex items-center gap-3">
            <BarChart3 className="text-primary w-8 h-8" />
            RELATÓRIO GERAL
          </h1>
          <p className="text-neutral-500 text-sm mt-1 uppercase tracking-widest font-bold">Unidade de Inteligência Operacional</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            disabled={pdfLoading}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all font-bold text-xs uppercase tracking-widest
              ${pdfLoading
                ? "bg-neutral-800 border border-neutral-700 text-neutral-500 cursor-not-allowed"
                : "bg-neutral-900 border border-neutral-800 text-neutral-300 hover:bg-neutral-800 active:scale-95"
              }`}
          >
            {pdfLoading ? (
              <>
                <span className="w-4 h-4 border-2 border-neutral-600 border-t-primary rounded-full animate-spin flex-shrink-0" />
                {pdfStatus || "Gerando..."}
              </>
            ) : (
              <>
                <Printer size={16} />
                Imprimir PDF
              </>
            )}
          </button>
          <button 
            onClick={applyFilters}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-xl hover:opacity-90 transition-all font-bold text-xs uppercase tracking-widest shadow-lg shadow-primary/20 active:scale-95"
          >
            <Search size={16} />
            Filtrar
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center overflow-x-auto p-1 bg-neutral-900 border border-neutral-800 rounded-2xl w-fit scrollbar-hide">
        {[
          { id: "completo", label: "Completo", icon: List },
          { id: "desempenho", label: "Desempenho", icon: Users },
          { id: "problemas", label: "Problemas", icon: AlertCircle },
          { id: "clientes", label: "Clientes", icon: LayoutGrid },
          { id: "km", label: "KM & Reembolso", icon: MapPin },
        ].map((m: any) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`
              flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all whitespace-nowrap
              ${mode === m.id ? "bg-primary text-primary-foreground shadow-md" : "text-neutral-500 hover:text-neutral-300"}
            `}
          >
            <m.icon size={14} />
            {m.label}
          </button>
        ))}
      </div>

      {/* Filters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 bg-neutral-900/50 p-6 rounded-[2rem] border border-neutral-800/50 backdrop-blur-sm shadow-inner">
        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-neutral-600 uppercase tracking-widest ml-1">Início</label>
          <input 
            type="date" 
            value={filters.dataInicio}
            onChange={(e) => handleFilterChange("dataInicio", e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:border-primary/50 transition-colors"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-neutral-600 uppercase tracking-widest ml-1">Fim</label>
          <input 
            type="date" 
            value={filters.dataFim}
            onChange={(e) => handleFilterChange("dataFim", e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:border-primary/50 transition-colors"
          />
        </div>
        
        {mode !== "km" && (
          <div className="space-y-1.5 animate-in fade-in duration-300">
            <label className="text-[10px] font-black text-neutral-600 uppercase tracking-widest ml-1">Status</label>
            <select 
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:border-primary/50 transition-colors"
            >
              <option value="all">TODOS</option>
              <option value="N">ABERTO</option>
              <option value="E">EM ANÁLISE</option>
              <option value="S">RESOLVIDO</option>
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-neutral-600 uppercase tracking-widest ml-1">Funcionário</label>
          <select 
            value={filters.techId}
            onChange={(e) => handleFilterChange("techId", e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:border-primary/50 transition-colors"
          >
            <option value="">TODOS</option>
            {tecnicos.map(t => (
              <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>{t.pessoa.no_pessoa}</option>
            ))}
          </select>
        </div>

        {mode !== "km" && (
          <>
            <div className="space-y-1.5 animate-in fade-in duration-300">
              <label className="text-[10px] font-black text-neutral-600 uppercase tracking-widest ml-1">Cliente</label>
              <select 
                value={filters.clienteId}
                onChange={(e) => handleFilterChange("clienteId", e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:border-primary/50 transition-colors"
              >
                <option value="">TODOS</option>
                {clientes.map(c => (
                  <option key={c.co_seq_pessoa_juridica} value={c.co_seq_pessoa_juridica}>{c.no_razao_social}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 animate-in fade-in duration-300">
              <label className="text-[10px] font-black text-neutral-600 uppercase tracking-widest ml-1">Categoria</label>
              <select 
                value={filters.categoriaId}
                onChange={(e) => handleFilterChange("categoriaId", e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:border-primary/50 transition-colors"
              >
                <option value="">TODAS</option>
                {categorias.map(c => (
                  <option key={c.co_seq_categoria_problema} value={c.co_seq_categoria_problema}>{c.ds_categoria_problema}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </div>

      {/* PDF truncation warning */}
      {mode === "completo" && data?.data?.length > PDF_MAX_ROWS && (
        <div className="flex items-center gap-3 px-5 py-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-400 text-xs font-bold">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>
            O PDF incluira apenas os primeiros {PDF_MAX_ROWS.toLocaleString("pt-BR")} de {data.data.length.toLocaleString("pt-BR")} registros.
            Use os filtros de data para exportar um periodo especifico.
          </span>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {mode === "km" ? (
          <>
            {[
              { label: "KM Total", value: `${calcTotalKm()} km`, color: "text-white" },
              { 
                label: "Cot. Gasolina", 
                value: `R$ ${precoGasolina.toFixed(2)}`, 
                color: "text-amber-500", 
                sub: "Preço por litro",
                editable: true 
              },
              { label: "Custo Combust.", value: `R$ ${rotas.reduce((acc, r) => acc + (calcKmItem(r) / (r.veiculo?.nu_consumo ? parseFloat(r.veiculo.nu_consumo) : 9.6) * precoGasolina), 0).toFixed(2)}`, color: "text-amber-400" },
              { label: "Total da Rota", value: `R$ ${(calcTotalReembolso() + rotas.reduce((acc, r) => acc + (calcKmItem(r) / (r.veiculo?.nu_consumo ? parseFloat(r.veiculo.nu_consumo) : 9.6) * precoGasolina), 0)).toFixed(2)}`, color: "text-primary", sub: "Comb. + Ajuda" },
            ].map(s => (
              <div key={s.label} className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex flex-col justify-center transition-all hover:border-primary/40 relative overflow-hidden group">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em]">{s.label}</p>
                  {s.editable && !editingGas && (
                    <button onClick={() => { setGasInput(precoGasolina.toFixed(2).replace(".", ",")); setEditingGas(true); }} className="p-1 hover:text-amber-400 text-neutral-500 transition-colors">
                      <Edit2 size={12} />
                    </button>
                  )}
                </div>
                
                {s.editable && editingGas ? (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-neutral-400 text-xs text-white">R$</span>
                    <input
                      autoFocus
                      value={gasInput}
                      onChange={e => setGasInput(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') handleUpdateGas(); if (e.key === 'Escape') setEditingGas(false); }}
                      className="w-16 bg-neutral-800 border border-neutral-700 rounded px-1 text-xs text-white outline-none py-0.5"
                    />
                    <button onClick={handleUpdateGas} className="p-0.5 text-emerald-400"><Check size={14} /></button>
                    <button onClick={() => setEditingGas(false)} className="p-0.5 text-red-400"><X size={14} /></button>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2">
                    <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                    {s.sub && <span className="text-[9px] text-neutral-600 font-bold uppercase">{s.sub}</span>}
                  </div>
                )}
                {s.label === "Total da Rota" && <div className="absolute right-0 top-0 bottom-0 w-1 bg-primary/30 group-hover:bg-primary transition-colors" />}
              </div>
            ))}
          </>
        ) : (
          <>
            {[
              { label: "Total O.S.", value: data.summary.total, color: "text-white" },
              { label: "Resolvidas", value: data.summary.resolvidas, color: "text-primary" },
              { label: "Em Aberto", value: data.summary.emAberto, color: "text-amber-500" },
              { label: "Eficiência", value: data.summary.total > 0 ? `${Math.round((data.summary.resolvidas / data.summary.total) * 100)}%` : "0%", color: "text-blue-500" },
            ].map(s => (
              <div key={s.label} className="bg-neutral-900 border border-neutral-800 p-5 rounded-2xl flex flex-col justify-center transition-all hover:border-primary/40">
                <p className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-1">{s.label}</p>
                <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Content Area */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-[2.5rem] overflow-hidden shadow-2xl min-h-[400px]">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="p-8">
            {mode === "completo" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-neutral-300">
                  <thead>
                    <tr className="border-b border-neutral-800 h-12 text-neutral-500 font-black uppercase tracking-widest">
                      <th className="pb-4">Chamado</th>
                      <th className="pb-4">Data</th>
                      <th className="pb-4">Cliente</th>
                      <th className="pb-4">Responsável</th>
                      <th className="pb-4">Problema</th>
                      <th className="pb-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/50">
                    {data.data.map((o: any) => (
                      <tr key={o.co_seq_ordem_servico} className="hover:bg-neutral-800/30 transition-colors group">
                        <td className="py-5 font-black text-primary">#{o.nu_chamado}</td>
                        <td className="py-5 opacity-70 group-hover:opacity-100 transition-opacity">{format(new Date(o.dt_inicio), "dd/MM/yyyy")}</td>
                        <td className="py-5 font-bold">{o.cliente?.no_razao_social || o.cliente_pf?.no_pessoa || "N/A"}</td>
                        <td className="py-5">{o.tecnico?.pessoa.no_pessoa || "N/A"}</td>
                        <td className="py-5 italic opacity-60 group-hover:opacity-100">{(o.ds_problema || '—').substring(0, 60)}{(o.ds_problema?.length ?? 0) > 60 ? '...' : ''}</td>
                        <td className="py-5 text-right">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase
                            ${o.st_resolvido === 'S' ? 'bg-primary/20 text-primary border border-primary/30' : 
                              o.st_resolvido === 'E' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 
                              'bg-amber-500/20 text-amber-500 border border-amber-500/30'}
                          `}>
                            {o.st_resolvido === 'S' ? 'Resolvido' : o.st_resolvido === 'E' ? 'Em Análise' : 'Aberto'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {mode === "km" && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-neutral-300">
                  <thead>
                    <tr className="border-b border-neutral-800 h-12 text-neutral-500 font-black uppercase tracking-widest">
                      <th className="pb-4">Data</th>
                      <th className="pb-4">Funcionário</th>
                      <th className="pb-4">Veículo</th>
                      <th className="pb-4">Destino</th>
                      <th className="pb-4 text-center">Distância</th>
                      <th className="pb-4 text-center">Combustível</th>
                      <th className="pb-4 text-center">Ajuda de Custo</th>
                      <th className="pb-4 text-right">Valor Final</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/50">
                    {rotas.map((r: any) => {
                      const km = calcKmItem(r);
                      const consumo = r.veiculo?.nu_consumo ? parseFloat(r.veiculo.nu_consumo) : 9.6;
                      const custoCombustivel = km > 0 && precoGasolina ? (km / consumo) * precoGasolina : 0;
                      return (
                        <tr key={r.co_seq_rota} className="hover:bg-neutral-800/30 transition-colors group">
                          <td className="py-5">
                            {r.dt_rota ? format(new Date(r.dt_rota), "dd/MM/yyyy") : "—"}
                            {r.isIntervencao && <span className="block text-[9px] text-amber-500 font-bold uppercase mt-1">O.S.</span>}
                          </td>
                          <td className="py-5 font-bold">{r.funcionario?.pessoa?.no_pessoa || "—"}</td>
                          <td className="py-5">
                             {r.ordem_servico ? (
                               <a href={`/chamados/${r.ordem_servico.co_seq_ordem_servico}`} className="text-primary hover:underline font-black">
                                 #{r.ordem_servico.nu_chamado}
                               </a>
                             ) : (
                               <span className="text-neutral-400">{r.veiculo ? `${r.veiculo.ds_modelo}` : "Particular"}</span>
                             )}
                          </td>
                          <td className="py-5 italic opacity-60">
                            {r.ordem_servico?.cliente?.no_razao_social || r.ds_destino || r.cliente?.no_razao_social || "N/A"}
                          </td>
                          <td className="py-5 text-center">
                             <span className="font-black text-white px-3 py-1 bg-neutral-800 rounded-lg">{km} KM</span>
                          </td>
                          <td className="py-5 text-center text-amber-500 font-bold">
                             {custoCombustivel > 0 ? `R$ ${custoCombustivel.toFixed(2)}` : "—"}
                          </td>
                          <td className="py-5 text-center text-blue-400 font-bold">
                             R$ {(km * 1.20).toFixed(2)}
                          </td>
                          <td className="py-5 text-right font-black text-primary text-sm">
                             R$ {(custoCombustivel + (km * 1.20)).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {mode === "problemas" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {data.summary.problemasFrequentes.map((p: any) => (
                   <div key={p.id} className="bg-neutral-950 p-6 rounded-3xl border border-neutral-800 hover:border-primary/40 transition-all group">
                     <div className="flex items-center justify-between mb-4">
                       <span className="text-[10px] font-black text-primary uppercase tracking-widest">{p.nome}</span>
                       <span className="text-2xl font-black text-white group-hover:text-primary transition-colors">{p.quantidade}</span>
                     </div>
                     <div className="w-full bg-neutral-900 rounded-full h-1.5 mt-2 overflow-hidden">
                       <div 
                        className="bg-primary h-full transition-all duration-1000" 
                        style={{ width: `${(p.quantidade / data.summary.total) * 100}%` }}
                       />
                     </div>
                   </div>
                 ))}
              </div>
            )}

            {mode === "desempenho" && (
              <div className="space-y-6">
                 {data.summary.desempenhoTecnicos.map((t: any) => (
                   <div key={t.id} className="flex items-center gap-6 p-4 bg-neutral-950 rounded-2xl border border-neutral-800/50 hover:bg-neutral-800/20 transition-all">
                     <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center font-black text-primary uppercase">
                       {(t.nome || '??').substring(0,2)}
                     </div>
                     <div className="flex-1">
                        <p className="font-bold text-neutral-100">{t.nome}</p>
                        <p className="text-[10px] text-neutral-500 uppercase tracking-widest">Atendimentos Realizados</p>
                     </div>
                     <div className="text-right">
                        <p className="text-2xl font-black text-primary">{t.quantidade}</p>
                        <p className="text-[9px] text-neutral-600 uppercase font-black italic">Operação de Campo</p>
                     </div>
                   </div>
                 ))}
              </div>
            )}

            {mode === "clientes" && (() => {
              const clienteMap: Record<string, { nome: string; total: number; resolvidos: number; emAberto: number }> = {};
              (data.data as any[]).forEach((o: any) => {
                const nome = o.cliente?.no_razao_social || o.cliente_pf?.no_pessoa || 'Desconhecido';
                if (!clienteMap[nome]) clienteMap[nome] = { nome, total: 0, resolvidos: 0, emAberto: 0 };
                clienteMap[nome].total++;
                if (o.st_resolvido === 'S') clienteMap[nome].resolvidos++;
                else clienteMap[nome].emAberto++;
              });
              const lista = Object.values(clienteMap).sort((a, b) => b.total - a.total);
              const maxTotal = lista[0]?.total || 1;

              if (lista.length === 0) return (
                <div className="flex flex-col items-center justify-center p-20 text-center opacity-30 italic">
                  <LayoutGrid size={48} className="mb-4 text-primary" />
                  <p className="font-black uppercase tracking-widest mb-2">Sem dados</p>
                  <p className="text-xs">Aplique os filtros para carregar as metricas por cliente.</p>
                </div>
              );

              return (
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-neutral-500 uppercase tracking-[0.2em] mb-4">
                    {lista.length} clientes
                  </p>
                  {lista.map((c, i) => {
                    const pct = Math.round((c.resolvidos / c.total) * 100);
                    return (
                      <div key={i} className="bg-neutral-950 rounded-2xl border border-neutral-800 p-4 hover:border-primary/30 transition-all">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center text-primary font-black text-xs">
                              {(c.nome || "?").charAt(0).toUpperCase()}
                            </div>
                            <span className="font-bold text-neutral-100 text-sm truncate max-w-[260px]">{c.nome}</span>
                          </div>
                          <div className="flex items-center gap-6 text-right shrink-0">
                            <div>
                              <p className="text-[9px] text-neutral-600 uppercase font-black">Total</p>
                              <p className="text-lg font-black text-white">{c.total}</p>
                            </div>
                            <div>
                              <p className="text-[9px] text-neutral-600 uppercase font-black">Resolvidos</p>
                              <p className="text-lg font-black text-primary">{c.resolvidos}</p>
                            </div>
                            <div>
                              <p className="text-[9px] text-neutral-600 uppercase font-black">Em Aberto</p>
                              <p className="text-lg font-black text-amber-500">{c.emAberto}</p>
                            </div>
                            <div className="w-14 text-right">
                              <p className="text-[9px] text-neutral-600 uppercase font-black">Efic.</p>
                              <p className={`text-lg font-black ${pct >= 80 ? "text-primary" : pct >= 50 ? "text-amber-500" : "text-red-500"}`}>{pct}%</p>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-1 mt-2">
                          <div className="h-1.5 rounded-full bg-primary transition-all" style={{ width: `${(c.resolvidos / maxTotal) * 100}%` }} />
                          <div className="h-1.5 rounded-full bg-amber-500 transition-all" style={{ width: `${(c.emAberto / maxTotal) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}

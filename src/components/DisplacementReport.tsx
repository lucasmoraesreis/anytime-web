"use client";

import { useState, useEffect, useCallback } from "react";
import {
  MapPin, Search, Filter, Loader2, Car, DollarSign,
  TrendingUp, RefreshCcw, FileText, Download, Fuel
} from "lucide-react";
import { getRotasReport, getFuncionariosComVeiculo, getUltimaCotacaoGasolina } from "@/app/actions/rota.actions";

export function DisplacementReport() {
  const [data, setData] = useState<any[]>([]);
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [precoGasolina, setPrecoGasolina] = useState(0);
  const [dtGasolina, setDtGasolina] = useState("");
  const [generatingPdf, setGeneratingPdf] = useState(false);

  const [filterFunc, setFilterFunc] = useState("");
  const [filterDataInicio, setFilterDataInicio] = useState("");
  const [filterDataFim, setFilterDataFim] = useState("");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getRotasReport({
        co_funcionario: filterFunc ? parseInt(filterFunc) : undefined,
        dataInicio: filterDataInicio || undefined,
        dataFim: filterDataFim || undefined,
      });
      if (res && "success" in res && res.success && "data" in res && res.data) {
        setData(res.data as any[]);
      } else {
        setData([]);
      }
    } catch (err) {
      console.error("Error loading report data:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, [filterFunc, filterDataInicio, filterDataFim]);

  useEffect(() => {
    loadData();
    getFuncionariosComVeiculo().then(res => {
      if (res && "success" in res && res.success && "data" in res && res.data) {
        setFuncionarios(res.data as any[]);
      }
    });
    getUltimaCotacaoGasolina().then(res => {
      if (res && "success" in res && res.success && "data" in res && res.data) {
        setPrecoGasolina(parseFloat((res.data as any).nu_valor || "0"));
        setDtGasolina((res.data as any).dt_gasolina || "");
      }
    });
  }, []);


  const handleFilter = () => loadData();

  const calcKm = (r: any) => (r.nu_km_final && r.nu_km_inicial) ? r.nu_km_final - r.nu_km_inicial : 0;

  const calcCusto = (r: any) => {
    const km = calcKm(r);
    if (km <= 0 || !r.veiculo?.nu_consumo || !precoGasolina) return 0;
    return (km / parseFloat(r.veiculo.nu_consumo)) * precoGasolina;
  };

  const totalKm = data.reduce((acc, r) => acc + calcKm(r), 0);
  const totalCusto = data.reduce((acc, r) => acc + calcCusto(r), 0);
  const totalReembolso = totalKm * 1.20;

  const selectedFuncName = filterFunc ? funcionarios.find((f: any) => f.co_seq_funcionario === parseInt(filterFunc))?.pessoa?.no_pessoa || "" : "";

  async function generatePdf() {
    setGeneratingPdf(true);
    try {
      const { generateReportPDF } = await import("@/lib/pdf-service");

      const filters = [];
      if (selectedFuncName) filters.push({ label: "Funcionário", value: selectedFuncName });
      if (filterDataInicio || filterDataFim) {
        const p = [filterDataInicio ? `De: ${new Date(filterDataInicio).toLocaleDateString("pt-BR")}` : "", filterDataFim ? `Até: ${new Date(filterDataFim).toLocaleDateString("pt-BR")}` : ""].filter(Boolean).join(" — ");
        filters.push({ label: "Período", value: p });
      }

      const summary = [
        { label: "KM Total", value: `${totalKm.toLocaleString("pt-BR")} km` },
        { label: "Combustível", value: `R$ ${totalCusto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` },
        { label: "Reembolso KM", value: `R$ ${totalReembolso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` },
        { label: "Total Geral", value: `R$ ${(totalCusto + totalReembolso).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` },
      ];

      const tableBody = data.map((r: any) => {
        const km = calcKm(r);
        const custo = calcCusto(r);
        const reembolso = km * 1.20;
        const totalRow = custo + reembolso;
        return [
          r.dt_rota ? new Date(r.dt_rota).toLocaleDateString("pt-BR") : "—",
          r.funcionario?.pessoa?.no_pessoa || "—",
          r.veiculo ? `${r.veiculo.ds_marca || ""} ${r.veiculo.ds_modelo}` : "—",
          r.ds_destino || r.cliente?.no_razao_social || "—",
          km > 0 ? km.toString() : "0",
          `R$ ${custo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          `R$ ${reembolso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
          `R$ ${totalRow.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
        ];
      });

      const tableFoot = [[
        "", "", "", "TOTAIS:",
        totalKm.toLocaleString("pt-BR"),
        `R$ ${totalCusto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
        `R$ ${totalReembolso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
        `R$ ${(totalCusto + totalReembolso).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      ]];

      await generateReportPDF({
        title: "Relatório de Deslocamentos",
        filename: `relatorio_deslocamento_${new Date().toISOString().split("T")[0]}.pdf`,
        filters,
        summary,
        tableHead: [["Data", "Funcionário", "Veículo", "Destino", "KM", "Combustível", "Reembolso KM", "Total"]],
        tableBody,
        tableFoot,
        gasInfo: `Cotação gasolina: R$ ${precoGasolina.toFixed(2)}/L${dtGasolina ? ` (${new Date(dtGasolina).toLocaleDateString("pt-BR")})` : ""}`,
      });
    } catch (err) {
      console.error("Erro ao gerar PDF:", err);
      alert("Erro ao gerar PDF. Tente novamente.");
    } finally {
      setGeneratingPdf(false);
    }
  }

  return (
    <div className="p-6 md:p-8 text-neutral-100 min-h-screen space-y-6">
      <div className="max-w-[1400px] mx-auto space-y-6">

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-neutral-800 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <FileText className="w-7 h-7 text-indigo-400" />
              Relatório de Deslocamentos
            </h1>
            <p className="text-neutral-400 text-sm mt-1">
              Selecione o funcionário e o período para gerar o relatório.
              {precoGasolina > 0 && <span className="text-amber-400 ml-2">⛽ R$ {precoGasolina.toFixed(2)}/L</span>}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={handleFilter} disabled={isLoading} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all disabled:opacity-50">
              <RefreshCcw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              Atualizar
            </button>
            <button onClick={generatePdf} disabled={generatingPdf || data.length === 0} className="flex items-center gap-2 px-4 py-2 bg-red-700 hover:bg-red-800 text-sm font-medium rounded-lg text-white transition-all disabled:opacity-50">
              {generatingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Gerar PDF
            </button>
          </div>
        </div>

        <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filtros
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] font-semibold text-neutral-500 uppercase">Funcionário</label>
              <select value={filterFunc} onChange={e => setFilterFunc(e.target.value)} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white outline-none mt-1 focus:ring-1 focus:ring-indigo-500/50">
                <option value="">Todos</option>
                {funcionarios.map((f: any) => <option key={f.co_seq_funcionario} value={f.co_seq_funcionario}>{f.pessoa?.no_pessoa}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] font-semibold text-neutral-500 uppercase">Data Início</label>
              <input type="date" value={filterDataInicio} onChange={e => setFilterDataInicio(e.target.value)} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white outline-none mt-1" />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-neutral-500 uppercase">Data Fim</label>
              <input type="date" value={filterDataFim} onChange={e => setFilterDataFim(e.target.value)} className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white outline-none mt-1" />
            </div>
            <div className="flex items-end">
              <button onClick={handleFilter} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-sm font-medium rounded-lg text-white transition-all">
                <Search className="w-4 h-4" /> Gerar Relatório
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-neutral-500 font-semibold uppercase">KM Total</p>
                <p className="text-3xl font-bold text-white mt-2">{isLoading ? "..." : totalKm.toLocaleString("pt-BR")}</p>
              </div>
              <div className="p-2.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20"><Car className="w-5 h-5 text-emerald-400" /></div>
            </div>
          </div>
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-neutral-500 font-semibold uppercase">Combustível</p>
                <p className="text-3xl font-bold text-amber-400 mt-2">{isLoading ? "..." : `R$ ${totalCusto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}</p>
              </div>
              <div className="p-2.5 bg-amber-500/10 rounded-lg border border-amber-500/20"><Fuel className="w-5 h-5 text-amber-400" /></div>
            </div>
          </div>
          <div className="bg-[#09090b] border border-neutral-800 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-neutral-500 font-semibold uppercase">Reembolso KM</p>
                <p className="text-3xl font-bold text-green-400 mt-2">{isLoading ? "..." : `R$ ${totalReembolso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}</p>
                <p className="text-[10px] text-green-400/60 mt-1">R$ 1,20/km</p>
              </div>
              <div className="p-2.5 bg-green-500/10 rounded-lg border border-green-500/20"><DollarSign className="w-5 h-5 text-green-400" /></div>
            </div>
          </div>
          <div className="bg-[#09090b] border border-indigo-800/40 rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-indigo-400 font-semibold uppercase">Total Geral</p>
                <p className="text-3xl font-bold text-indigo-300 mt-2">{isLoading ? "..." : `R$ ${(totalCusto + totalReembolso).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}</p>
                <p className="text-[10px] text-indigo-400/60 mt-1">Combustível + Reembolso</p>
              </div>
              <div className="p-2.5 bg-indigo-500/10 rounded-lg border border-indigo-500/20"><TrendingUp className="w-5 h-5 text-indigo-400" /></div>
            </div>
          </div>
        </div>

        <div className="bg-[#09090b] border border-neutral-800 rounded-xl overflow-hidden shadow-2xl">
          <div className="bg-neutral-900 border-b border-neutral-700/50 px-6 py-4 flex items-center justify-between">
            <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-4 h-4" /> Registros
            </h3>
            <span className="text-[10px] font-bold text-neutral-500">{data.length} registros</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-neutral-400 text-xs border-b border-neutral-700/50 bg-neutral-900 uppercase tracking-wider">
                  <th className="p-4 pl-6">Data</th>
                  <th className="p-4">Funcionário</th>
                  <th className="p-4">Veículo</th>
                  <th className="p-4">Destino</th>
                  <th className="p-4">KM</th>
                  <th className="p-4">Combustível</th>
                  <th className="p-4">Reembolso KM</th>
                  <th className="p-4">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-700/30">
                {isLoading ? (
                  <tr><td colSpan={8} className="p-16 text-center"><Loader2 className="animate-spin text-indigo-400 mx-auto mb-3" size={28} /><p className="text-xs text-neutral-500">Carregando...</p></td></tr>
                ) : data.length === 0 ? (
                  <tr><td colSpan={8} className="p-16 text-center text-neutral-500 text-sm">Nenhum deslocamento encontrado.</td></tr>
                ) : data.map((r: any) => {
                  const km = calcKm(r);
                  const custo = calcCusto(r);
                  const reembolso = km * 1.20;
                  const totalRow = custo + reembolso;
                  return (
                    <tr key={r.co_seq_rota} className="hover:bg-neutral-800/40 transition-colors">
                      <td className="p-4 pl-6 font-mono text-xs text-neutral-300">{r.dt_rota ? new Date(r.dt_rota).toLocaleDateString("pt-BR") : "—"}</td>
                      <td className="p-4 text-sm font-semibold text-white">{r.funcionario?.pessoa?.no_pessoa || "—"}</td>
                      <td className="p-4 text-xs text-neutral-400">{r.veiculo ? `${r.veiculo.ds_marca || ""} ${r.veiculo.ds_modelo}` : "—"}</td>
                      <td className="p-4 text-sm text-neutral-300 max-w-[180px] truncate">{r.ds_destino || r.cliente?.no_razao_social || "—"}</td>
                      <td className="p-4">{km > 0 ? <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">{km} KM</span> : <span className="text-xs text-neutral-500">0 KM</span>}</td>
                      <td className="p-4 text-sm font-semibold text-amber-400">R$ {custo.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                      <td className="p-4 text-sm font-semibold text-green-400">R$ {reembolso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                      <td className="p-4 text-sm font-bold text-indigo-300">R$ {totalRow.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {!isLoading && data.length > 0 && (
            <div className="bg-neutral-900 border-t border-neutral-700/50 px-6 py-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="text-center">
                  <p className="text-[10px] text-neutral-500 uppercase font-semibold">Registros</p>
                  <p className="text-sm font-bold text-white">{data.length}</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-neutral-500 uppercase font-semibold">KM Total</p>
                  <p className="text-sm font-bold text-emerald-400">{totalKm.toLocaleString("pt-BR")} KM</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-neutral-500 uppercase font-semibold">Combustível</p>
                  <p className="text-sm font-bold text-amber-400">R$ {totalCusto.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-neutral-500 uppercase font-semibold">Reembolso KM</p>
                  <p className="text-sm font-bold text-green-400">R$ {totalReembolso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="text-center bg-indigo-500/10 rounded-lg py-2 border border-indigo-500/20">
                  <p className="text-[10px] text-indigo-400 uppercase font-semibold">Total Geral</p>
                  <p className="text-sm font-bold text-indigo-300">R$ {(totalCusto + totalReembolso).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

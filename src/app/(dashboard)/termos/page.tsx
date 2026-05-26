"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  FileText, PackageCheck, Truck, Wrench, Printer, ArrowLeft,
  CheckCircle2, Plus, Trash2, Phone, Globe, MapPin,
  Pencil, Eye, EyeOff, Upload, RotateCcw,
} from "lucide-react";

// ─── Social media SVG icons ───────────────────────────────────────────────────
const IgIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
    <circle cx="12" cy="12" r="4.5"/>
    <circle cx="17.5" cy="6.5" r="1" fill="white" stroke="none"/>
  </svg>
);
const FbIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="white">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
  </svg>
);
const LiIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="white">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7H10V9h4v2a6 6 0 0 1 2-3z"/>
    <rect x="2" y="9" width="4" height="12"/>
    <circle cx="4" cy="4" r="2"/>
  </svg>
);

// ─── Types ────────────────────────────────────────────────────────────────────
interface TermoModel { id: string; title: string; description: string; icon: React.ReactNode; color: string; }
interface ItemRow { id: string; nr: string; qtd: string; descricao: string; obs: string; }
type FooterIconType = "phone" | "globe" | "mappin" | "none";
interface FooterItem { id: string; icon: FooterIconType; text: string; }
interface HeaderLine { id: string; text: string; }
interface DocConfig {
  logoSrc: string; showLogo: boolean; headerLines: HeaderLine[];
  docTitle: string; showTitle: boolean;
  sectionLabel: string; clienteLabel: string; dateLabel: string;
  declarationText: string; signatureLabel: string;
  footerItems: FooterItem[]; footerSocial: string; showFooterSocial: boolean;
}

// ─── Models ───────────────────────────────────────────────────────────────────
const MODELS: TermoModel[] = [
  { id: "entrega",   title: "Entrega de Equipamento",  description: "Para registro de entrega de novos equipamentos ou devoluções.", icon: <PackageCheck className="w-8 h-8"/>, color: "from-emerald-500 to-teal-600" },
  { id: "retirada",  title: "Retirada de Equipamento", description: "Para coleta de equipamentos para manutenção em bancada.",        icon: <Truck className="w-8 h-8"/>,        color: "from-blue-500 to-indigo-600" },
  { id: "manutencao",title: "Visita Técnica",           description: "Relatório de serviço realizado in-loco (preventiva/corretiva).", icon: <Wrench className="w-8 h-8"/>,       color: "from-orange-500 to-red-600" },
];

function makeDefaultConfig(id: string): DocConfig {
  const map: Record<string, Partial<DocConfig>> = {
    entrega:    { docTitle: "TERMO DE RECEBIMENTO",           sectionLabel: "Material (s)",       dateLabel: "Data de Entrega",  declarationText: "declaro ter recebido o (s) material (s) listado. O material permanecerá sob a minha responsabilidade por extravio ou danos verificados após a retirada do material, neste caso, providenciarei o reparo ou reposição do mesmo." },
    retirada:   { docTitle: "TERMO DE RETIRADA DE EQUIPAMENTO", sectionLabel: "Equipamento (s)", dateLabel: "Data de Retirada", declarationText: "declaro ter entregue à ANYTIME o (s) equipamento (s) listado (s) para fins de manutenção técnica. Estou ciente de que serei notificado sobre o diagnóstico e aprovação do orçamento antes de qualquer intervenção." },
    manutencao: { docTitle: "RELATÓRIO DE VISITA TÉCNICA",    sectionLabel: "Serviços Realizados", dateLabel: "Data da Visita",  declarationText: "atesto que os serviços técnicos descritos acima foram realizados conforme solicitado, estando ciente das recomendações e condições apresentadas pelo técnico responsável da ANYTIME." },
  };
  return {
    logoSrc: "", showLogo: true, headerLines: [], showTitle: true,
    clienteLabel: "Cliente", signatureLabel: "Assinatura do Responsável",
    footerItems: [
      { id: "f1", icon: "phone",  text: "(61) 3034-2270" },
      { id: "f2", icon: "globe",  text: "www.anytimesolucoes.com.br" },
      { id: "f3", icon: "mappin", text: "SCEN Trecho 3 Conjunto 3 Lote 2A/2B\nAsas Norte | Brasília - DF" },
    ],
    footerSocial: "@anytimesolucoes", showFooterSocial: true,
    ...map[id],
  } as DocConfig;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function uid() { return Math.random().toString(36).slice(2); }

function formatDatePT(s: string) {
  if (!s) return "";
  const m = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const [y, mo, d] = s.split("-");
  return `${parseInt(d)} de ${m[parseInt(mo)-1]} de ${y}`;
}

const FICONS: Record<FooterIconType, React.ReactNode> = {
  phone: <Phone className="w-4 h-4"/>, globe: <Globe className="w-4 h-4"/>,
  mappin: <MapPin className="w-4 h-4"/>, none: null,
};

function AutoTextarea({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (ref.current) { ref.current.style.height = "auto"; ref.current.style.height = ref.current.scrollHeight + "px"; } }, [value]);
  return <textarea ref={ref} rows={1} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={className} style={{ resize: "none", overflow: "hidden" }}/>;
}

function EditBar({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-2 flex-wrap bg-yellow-50 border border-dashed border-yellow-400 rounded px-2 py-1 mb-1 print:hidden text-xs">{children}</div>;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function TermosPage() {
  const [selectedModel, setSelectedModel] = useState<TermoModel | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [cfg, setCfg] = useState<DocConfig>(makeDefaultConfig("entrega"));
  const [form, setForm] = useState({ cliente: "", documento: "", responsavel: "", data: "" });
  const [items, setItems] = useState<ItemRow[]>([{ id: uid(), nr: "01", qtd: "", descricao: "", obs: "" }]);
  const logoRef = useRef<HTMLInputElement>(null);

  const upd = (p: Partial<DocConfig>) => setCfg(prev => ({ ...prev, ...p }));

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = ev => upd({ logoSrc: ev.target?.result as string, showLogo: true });
    r.readAsDataURL(f);
  };

  const addHeaderLine  = () => upd({ headerLines: [...cfg.headerLines, { id: uid(), text: "" }] });
  const removeHeaderLine = (id: string) => upd({ headerLines: cfg.headerLines.filter(l => l.id !== id) });
  const updateHeaderLine = (id: string, text: string) => upd({ headerLines: cfg.headerLines.map(l => l.id === id ? { ...l, text } : l) });

  const addRow    = () => setItems(p => [...p, { id: uid(), nr: String(p.length + 1).padStart(2, "0"), qtd: "", descricao: "", obs: "" }]);
  const removeRow = (id: string) => setItems(p => p.filter(r => r.id !== id));
  const updateRow = (id: string, f: keyof Omit<ItemRow,"id">, v: string) => setItems(p => p.map(r => r.id === id ? { ...r, [f]: v } : r));

  const addFI    = () => upd({ footerItems: [...cfg.footerItems, { id: uid(), icon: "phone", text: "Novo item" }] });
  const removeFI = (id: string) => upd({ footerItems: cfg.footerItems.filter(f => f.id !== id) });
  const updateFI = (id: string, p: Partial<FooterItem>) => upd({ footerItems: cfg.footerItems.map(f => f.id === id ? { ...f, ...p } : f) });

  const handleSelect = (model: TermoModel) => {
    setSelectedModel(model); setCfg(makeDefaultConfig(model.id));
    setForm({ cliente: "", documento: "", responsavel: "", data: "" });
    setItems([{ id: uid(), nr: "01", qtd: "", descricao: "", obs: "" }]); setEditMode(false);
  };

  if (selectedModel) {
    const logoSrc = cfg.logoSrc || "/logo.png";

    return (
      <>
        <style>{`
          @media print {
            @page { size: A4; margin: 0; }

            /* ── Forçar impressão de cores em TUDO ── */
            html, html * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }

            /* ── Esconder tudo fora do A4 ── */
            html, body {
              margin: 0 !important; padding: 0 !important;
              width: 21cm !important; height: 29.7cm !important;
              overflow: hidden !important;
            }
            body > * { display: none !important; }
            body > div:has(#termo-a4) { display: block !important; }
            body > div:has(#termo-a4) > * { display: none !important; }
            body > div:has(#termo-a4) > div:has(#termo-a4) { display: block !important; }
            body > div:has(#termo-a4) > div:has(#termo-a4) > * { display: none !important; }
            body > div:has(#termo-a4) > div:has(#termo-a4) > div:has(#termo-a4) { display: block !important; }

            #termo-a4 {
              display: flex !important; flex-direction: column !important;
              position: fixed !important; top: 0 !important; left: 0 !important;
              width: 21cm !important; height: 29.7cm !important;
              margin: 0 !important; padding: 0 !important;
              box-shadow: none !important; border: none !important; border-radius: 0 !important;
              overflow: visible !important;
              background: white !important;
            }
            #termo-a4, #termo-a4 * {
              visibility: visible !important;
            }

            /* ── Elementos interativos → parecer texto estático ── */
            #termo-a4 input::placeholder,
            #termo-a4 textarea::placeholder { color: transparent !important; }
            #termo-a4 input:not([type="date"]),
            #termo-a4 textarea, #termo-a4 select {
              border-color: transparent !important; outline: none !important;
              background: transparent !important;
              box-shadow: none !important;
            }
            /* Esconder o date picker nativo */
            #termo-a4 input[type="date"]::-webkit-calendar-picker-indicator { display: none !important; }
            #termo-a4 input[type="date"] {
              border-color: transparent !important; outline: none !important;
              background: transparent !important;
              -webkit-appearance: none !important;
            }

            /* ── Forçar tabela com bordas no header ── */
            #termo-a4 table thead tr {
              background-color: #72bf44 !important;
            }
            #termo-a4 table thead th {
              background-color: #72bf44 !important;
              color: white !important;
            }

            /* ── Barra verde de redes sociais ── */
            #termo-a4 [data-print-bg="social-bar"] {
              background-color: #3d9118 !important;
            }

            /* ── Losangos decorativos ── */
            #termo-a4 [data-print-bg="diamond-dark"] { background-color: #4da820 !important; }
            #termo-a4 [data-print-bg="diamond-light"] { background-color: #b8e07a !important; }

            /* ── Faixas geométricas do cabeçalho ── */
            #termo-a4 [data-print-bg="geo-1"] { background-color: #3d9118 !important; }
            #termo-a4 [data-print-bg="geo-2"] { background-color: #72bf44 !important; }
            #termo-a4 [data-print-bg="geo-3"] { background-color: #96cc62 !important; }
            #termo-a4 [data-print-bg="geo-4"] { background-color: #cce99a !important; }

            /* ── Esconder elementos de edição na impressão ── */
            .print\\:hidden { display: none !important; }
          }
        `}</style>
        <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload}/>

        <div className="p-6">
          {/* Toolbar */}
          <div className="max-w-[21cm] mx-auto mb-4 flex items-center justify-between print:hidden">
            <button onClick={() => setSelectedModel(null)} className="flex items-center gap-2 text-slate-500 hover:text-emerald-500 transition-colors">
              <ArrowLeft className="w-5 h-5"/> Voltar para modelos
            </button>
            <div className="flex items-center gap-3">
              <button onClick={() => setEditMode(v => !v)} className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all text-sm font-medium ${editMode ? "bg-yellow-400 border-yellow-500 text-yellow-900" : "bg-slate-700 border-slate-600 text-slate-300 hover:border-yellow-400 hover:text-yellow-300"}`}>
                <Pencil className="w-4 h-4"/> {editMode ? "Modo edição ativado" : "Editar estrutura"}
              </button>
              <button onClick={() => window.print()} className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg transition-all text-sm">
                <Printer className="w-5 h-5"/> Imprimir / Salvar PDF
              </button>
            </div>
          </div>
          {editMode && (
            <div className="max-w-[21cm] mx-auto mb-4 print:hidden">
              <p className="text-xs text-yellow-400 bg-yellow-400/10 border border-yellow-400/30 rounded-lg px-4 py-2">
                Modo edição ativo — campos em amarelo são editáveis. Use os botões de cada seção para adicionar, remover ou ocultar elementos.
              </p>
            </div>
          )}

          {/* ══ A4 ══ */}
          <div id="termo-a4" className="relative max-w-[21cm] mx-auto bg-white shadow-2xl rounded-xl border border-slate-200 min-h-[29.7cm] flex flex-col overflow-hidden">

            {/* ══════════════════ CABEÇALHO ══════════════════ */}
            <div>
              {/* Edit controls */}
              {editMode && (
                <div className="px-8 pt-2 print:hidden">
                  <EditBar>
                    <span className="font-semibold text-yellow-800">Logo:</span>
                    <button onClick={() => logoRef.current?.click()} className="flex items-center gap-1 px-2 py-0.5 bg-white border border-yellow-400 rounded text-yellow-800 hover:bg-yellow-100"><Upload className="w-3 h-3"/> Trocar imagem</button>
                    {cfg.logoSrc && <button onClick={() => upd({ logoSrc: "" })} className="flex items-center gap-1 px-2 py-0.5 bg-white border border-yellow-400 rounded text-yellow-800 hover:bg-yellow-100"><RotateCcw className="w-3 h-3"/> Restaurar padrão</button>}
                    <button onClick={() => upd({ showLogo: !cfg.showLogo })} className="flex items-center gap-1 px-2 py-0.5 bg-white border border-yellow-400 rounded text-yellow-800 hover:bg-yellow-100">
                      {cfg.showLogo ? <><EyeOff className="w-3 h-3"/> Ocultar logo</> : <><Eye className="w-3 h-3"/> Mostrar logo</>}
                    </button>
                  </EditBar>
                </div>
              )}

              {/* ── Faixa geométrica ── */}
              <div className="relative overflow-hidden" style={{ height: "2.3cm", background: "white" }} aria-hidden="true">
                {/* esquerda — escuro */}
                <div className="absolute inset-0" data-print-bg="geo-1" style={{ background: "#3d9118", clipPath: "polygon(0 0, 58% 0, 36% 100%, 0 100%)" }}/>
                {/* esquerda — médio (sobreposição) */}
                <div className="absolute inset-0" data-print-bg="geo-2" style={{ background: "#72bf44", clipPath: "polygon(0 0, 44% 0, 22% 100%, 0 100%)" }}/>
                {/* direita — médio-claro */}
                <div className="absolute inset-0" data-print-bg="geo-3" style={{ background: "#96cc62", clipPath: "polygon(46% 0, 100% 0, 100% 100%, 64% 100%)" }}/>
                {/* direita — claríssimo */}
                <div className="absolute inset-0" data-print-bg="geo-4" style={{ background: "#cce99a", clipPath: "polygon(58% 0, 100% 0, 100% 100%, 76% 100%)" }}/>
              </div>

              {/* ── Área branca com logo ── */}
              {cfg.showLogo && (
                <div className="flex justify-center" style={{ background: "white", paddingTop: "0.45cm", paddingBottom: "0.55cm" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoSrc} alt="Logo" style={{ width: "50%", maxWidth: 310, height: "auto", objectFit: "contain" }}/>
                </div>
              )}

              {/* Linhas extras do cabeçalho */}
              {cfg.headerLines.map(line => (
                <div key={line.id} className="text-center mb-1 flex items-center justify-center gap-2" style={{ paddingLeft: "2cm", paddingRight: "2cm" }}>
                  {editMode ? (
                    <>
                      <input type="text" value={line.text} onChange={e => updateHeaderLine(line.id, e.target.value)} placeholder="Texto do cabeçalho..." className="text-sm text-black text-center bg-yellow-50 border border-dashed border-yellow-400 rounded px-2 outline-none flex-1 max-w-sm"/>
                      <button onClick={() => removeHeaderLine(line.id)} className="text-red-400 hover:text-red-600 print:hidden"><Trash2 className="w-3 h-3"/></button>
                    </>
                  ) : <span className="text-sm text-black">{line.text}</span>}
                </div>
              ))}
              {editMode && (
                <div className="text-center print:hidden" style={{ paddingBottom: "0.2cm" }}>
                  <button onClick={addHeaderLine} className="text-xs text-emerald-600 hover:text-emerald-700 flex items-center gap-1 mx-auto"><Plus className="w-3 h-3"/> Adicionar linha no cabeçalho</button>
                </div>
              )}

              {/* Título */}
              {editMode && (
                <div style={{ padding: "0 2cm 0.1cm 2cm" }}>
                  <EditBar>
                    <span className="font-semibold text-yellow-800">Título:</span>
                    <button onClick={() => upd({ showTitle: !cfg.showTitle })} className="flex items-center gap-1 px-2 py-0.5 bg-white border border-yellow-400 rounded text-yellow-800 hover:bg-yellow-100">
                      {cfg.showTitle ? <><EyeOff className="w-3 h-3"/> Ocultar</> : <><Eye className="w-3 h-3"/> Mostrar</>}
                    </button>
                  </EditBar>
                </div>
              )}
              {cfg.showTitle && (
                <div className="text-center" style={{ paddingLeft: "2cm", paddingRight: "2cm", paddingBottom: "0.5cm" }}>
                  {editMode
                    ? <input type="text" value={cfg.docTitle} onChange={e => upd({ docTitle: e.target.value })} className="text-base font-bold text-black underline uppercase tracking-wide text-center bg-yellow-50 border border-dashed border-yellow-400 rounded px-2 outline-none w-full"/>
                    : <h1 className="text-base font-bold text-black underline uppercase tracking-wide">{cfg.docTitle}</h1>}
                </div>
              )}
            </div>

            {/* ══ CONTEÚDO (com padding lateral) ══ */}
            <div className="flex-1 flex flex-col" style={{ padding: "0 2cm" }}>

              {/* Items table */}
              <div className="mb-5">
                <div className="mb-2">
                  {editMode
                    ? <input type="text" value={cfg.sectionLabel} onChange={e => upd({ sectionLabel: e.target.value })} className="text-sm font-medium text-black bg-yellow-50 border border-dashed border-yellow-400 rounded px-1 outline-none w-48"/>
                    : <p className="text-sm text-black font-medium">{cfg.sectionLabel}</p>}
                </div>
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr style={{ backgroundColor: "#72bf44" }}>
                      <th className="border border-slate-300 px-3 py-2 text-white font-bold text-left w-12">NR.</th>
                      <th className="border border-slate-300 px-3 py-2 text-white font-bold text-left w-20">QTD</th>
                      <th className="border border-slate-300 px-3 py-2 text-white font-bold text-left">DESCRIÇÃO</th>
                      <th className="border border-slate-300 px-3 py-2 text-white font-bold text-left w-32">OBS</th>
                      <th className="border-0 w-8 print:hidden"/>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((row, i) => (
                      <tr key={row.id}>
                        <td className="border border-slate-300 px-1 py-1 align-top">
                          <input type="text" value={row.nr} onChange={e => updateRow(row.id,"nr",e.target.value)} className="w-full bg-transparent outline-none text-black text-sm text-center px-1 py-0.5" placeholder="01"/>
                        </td>
                        <td className="border border-slate-300 px-1 py-1 align-top">
                          <input type="text" value={row.qtd} onChange={e => updateRow(row.id,"qtd",e.target.value)} className="w-full bg-transparent outline-none text-black text-sm px-2 py-0.5" placeholder="—"/>
                        </td>
                        <td className="border border-slate-300 px-1 py-1 align-top">
                          <AutoTextarea value={row.descricao} onChange={v => updateRow(row.id,"descricao",v)} placeholder="Descrição do item..." className="w-full bg-transparent outline-none text-black text-sm px-2 py-0.5 leading-snug"/>
                        </td>
                        <td className="border border-slate-300 px-1 py-1 align-top">
                          <AutoTextarea value={row.obs} onChange={v => updateRow(row.id,"obs",v)} placeholder="—" className="w-full bg-transparent outline-none text-black text-sm px-2 py-0.5 leading-snug"/>
                        </td>
                        <td className="border-0 px-1 py-1 align-top pt-2 print:hidden">
                          {items.length > 1 && <button onClick={() => removeRow(row.id)} className="text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4"/></button>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <button onClick={addRow} className="mt-2 flex items-center gap-1 text-emerald-600 hover:text-emerald-700 text-xs font-medium print:hidden">
                  <Plus className="w-4 h-4"/> Adicionar item
                </button>
              </div>

              {/* Client & Date */}
              <div className="mb-6 space-y-2">
                <div className="flex items-baseline gap-2">
                  {editMode
                    ? <input type="text" value={cfg.clienteLabel+":"} onChange={e => upd({ clienteLabel: e.target.value.replace(/:$/,"") })} className="text-sm font-bold text-black bg-yellow-50 border border-dashed border-yellow-400 rounded px-1 outline-none w-28"/>
                    : <span className="text-sm font-bold text-black whitespace-nowrap">{cfg.clienteLabel}:</span>}
                  <input type="text" value={form.cliente} onChange={e => setForm({ ...form, cliente: e.target.value })} placeholder="Nome do cliente / Razão social"
                    className="flex-1 bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none text-sm text-black font-medium placeholder:text-slate-300 print:placeholder:text-transparent print:border-transparent"/>
                </div>
                <div className="flex items-baseline gap-2">
                  {editMode
                    ? <input type="text" value={cfg.dateLabel+":"} onChange={e => upd({ dateLabel: e.target.value.replace(/:$/,"") })} className="text-sm font-bold text-black bg-yellow-50 border border-dashed border-yellow-400 rounded px-1 outline-none w-36"/>
                    : <span className="text-sm font-bold text-black whitespace-nowrap">{cfg.dateLabel}:</span>}
                  {form.data && <span className="text-sm text-black hidden print:inline">{formatDatePT(form.data)}</span>}
                  <input type="date" value={form.data} onChange={e => setForm({ ...form, data: e.target.value })} className="bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none text-sm print:hidden" style={{ color: form.data ? "black" : "transparent" }}/>
                </div>
              </div>

              {/* Declaration */}
              <div className="mb-8 flex-1">
                <p className="text-sm text-black leading-relaxed text-justify">
                  Eu,{" "}
                  <input type="text" value={form.responsavel} onChange={e => setForm({ ...form, responsavel: e.target.value })} placeholder="Nome do responsável"
                    className="inline bg-transparent border-b border-slate-300 focus:border-emerald-500 outline-none text-sm text-black font-medium placeholder:text-slate-300 print:placeholder:text-transparent print:border-transparent mx-1 w-56"/>{" "}
                  {editMode
                    ? <AutoTextarea value={cfg.declarationText} onChange={v => upd({ declarationText: v })} className="inline-block w-full bg-yellow-50 border border-dashed border-yellow-400 rounded px-2 outline-none text-sm text-black leading-relaxed mt-1"/>
                    : cfg.declarationText}
                </p>
              </div>

              {/* Signature */}
              <div className="mb-6 flex flex-col items-center w-72 mx-auto">
                <div className="border-t border-black w-full pt-2 text-center">
                  {editMode
                    ? <input type="text" value={cfg.signatureLabel} onChange={e => upd({ signatureLabel: e.target.value })} className="text-xs text-black text-center bg-yellow-50 border border-dashed border-yellow-400 rounded px-1 outline-none w-52"/>
                    : <span className="text-xs text-black">{cfg.signatureLabel}</span>}
                </div>
                <div className="mt-2 text-center">
                  <input type="text" value={form.documento} onChange={e => setForm({ ...form, documento: e.target.value })} placeholder="CPF / CNPJ"
                    className="bg-transparent outline-none text-sm text-center placeholder:text-slate-300 print:placeholder:text-transparent" style={{ color: "#72bf44" }}/>
                </div>
              </div>
            </div>

            {/* ══════════════════ RODAPÉ ══════════════════ */}
            {/* Losangos decorativos — absolute no #termo-a4, canto inf. direito */}
            <div className="absolute pointer-events-none" aria-hidden="true"
              style={{ bottom: "1.8cm", right: 0, width: "4.5cm", height: "4.5cm" }}>
              <div data-print-bg="diamond-dark" style={{ position: "absolute", width: "3.2cm", height: "3.2cm", background: "#4da820", transform: "rotate(45deg)", right: "-1.3cm", bottom: "-0.6cm" }}/>
              <div data-print-bg="diamond-light" style={{ position: "absolute", width: "2.2cm", height: "2.2cm", background: "#b8e07a", transform: "rotate(45deg)", right: "0.15cm", bottom: "0.6cm" }}/>
            </div>

            <div className="mt-auto">
              {/* Edit controls */}
              {editMode && (
                <div style={{ padding: "0 2cm 0.2cm 2cm" }}>
                  <EditBar>
                    <span className="font-semibold text-yellow-800">Rodapé:</span>
                    <button onClick={addFI} className="flex items-center gap-1 px-2 py-0.5 bg-white border border-yellow-400 rounded text-yellow-800 hover:bg-yellow-100">
                      <Plus className="w-3 h-3"/> Adicionar item
                    </button>
                  </EditBar>
                </div>
              )}

              {/* Linha de contatos */}
              <div style={{ padding: "0.5cm 2cm 0.4cm 2cm" }}>
                <div className="flex items-start justify-around text-xs text-slate-600" style={{ paddingRight: "3.5cm" }}>
                  {cfg.footerItems.map(item => (
                    <div key={item.id} className="flex flex-col items-center gap-1 text-center">
                      {editMode ? (
                        <div className="flex flex-col items-center gap-1">
                          <div className="flex items-center gap-1">
                            <select value={item.icon} onChange={e => updateFI(item.id, { icon: e.target.value as FooterIconType })} className="bg-yellow-50 border border-dashed border-yellow-400 rounded text-xs outline-none">
                              <option value="phone">📞</option>
                              <option value="globe">🌐</option>
                              <option value="mappin">📍</option>
                              <option value="none">—</option>
                            </select>
                            <button onClick={() => removeFI(item.id)} className="text-red-400 hover:text-red-600"><Trash2 className="w-3 h-3"/></button>
                          </div>
                          <input type="text" value={item.text} onChange={e => updateFI(item.id, { text: e.target.value })} className="bg-yellow-50 border border-dashed border-yellow-400 rounded px-1 outline-none text-xs text-slate-600 w-32 text-center"/>
                        </div>
                      ) : (
                        <>
                          {item.icon !== "none" && (
                            <span className="inline-flex items-center justify-center rounded-full border border-slate-500 text-slate-600 mb-1"
                              style={{ width: "1cm", height: "1cm" }}>
                              {FICONS[item.icon]}
                            </span>
                          )}
                          <span className="leading-tight whitespace-pre-line">{item.text}</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Barra verde — redes sociais */}
              {cfg.showFooterSocial ? (
                <div className="flex items-center gap-2" data-print-bg="social-bar" style={{ background: "#3d9118", padding: "0.2cm 2cm" }}>
                  {editMode ? (
                    <>
                      <input type="text" value={cfg.footerSocial} onChange={e => upd({ footerSocial: e.target.value })}
                        className="bg-transparent border-b border-white outline-none text-xs text-white w-40"/>
                      <button onClick={() => upd({ showFooterSocial: false })} className="text-red-300 hover:text-red-100 print:hidden">
                        <Trash2 className="w-3 h-3"/>
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded" style={{ border: "1.5px solid white" }}><IgIcon/></span>
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded" style={{ border: "1.5px solid white" }}><FbIcon/></span>
                      <span className="inline-flex items-center justify-center w-5 h-5 rounded" style={{ border: "1.5px solid white" }}><LiIcon/></span>
                      <span className="text-white text-xs font-medium">{cfg.footerSocial}</span>
                    </>
                  )}
                </div>
              ) : editMode ? (
                <div className="text-center py-1 print:hidden">
                  <button onClick={() => upd({ showFooterSocial: true })} className="text-xs text-emerald-600 hover:text-emerald-700 flex items-center gap-1 mx-auto">
                    <Plus className="w-3 h-3"/> Adicionar barra social
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </>
    );
  }

  // ── Seleção de modelo ──────────────────────────────────────────────────────
  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-12">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-500 rounded-lg shadow-lg shadow-emerald-500/20"><FileText className="text-white w-6 h-6"/></div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Central de Termos</h1>
          </div>
          <p className="text-slate-400 text-lg">Selecione um modelo de documento para preenchimento e impressão.</p>
        </header>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {MODELS.map(model => (
            <button key={model.id} onClick={() => handleSelect(model)} className="group relative bg-slate-800/40 backdrop-blur-sm rounded-3xl border border-slate-700/50 hover:border-emerald-500 transition-all duration-500 p-8 text-left overflow-hidden shadow-xl hover:-translate-y-2">
              <div className={`absolute inset-0 bg-gradient-to-br ${model.color} opacity-0 group-hover:opacity-10 transition-opacity duration-500`}/>
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${model.color} flex items-center justify-center text-white mb-6 transform group-hover:scale-110 transition-transform duration-500 shadow-xl shadow-black/20`}>{model.icon}</div>
              <h2 className="text-xl font-bold text-white mb-3 group-hover:text-emerald-400 transition-colors">{model.title}</h2>
              <p className="text-slate-400 leading-relaxed mb-6 text-sm">{model.description}</p>
              <div className="flex items-center gap-2 text-emerald-500 font-bold text-xs uppercase tracking-wider group-hover:translate-x-2 transition-transform">Preencher modelo <ArrowLeft className="w-4 h-4 rotate-180"/></div>
            </button>
          ))}
        </div>
        <div className="mt-20 p-8 bg-slate-800/20 border border-slate-700/30 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500"/>
            <div>
              <h3 className="text-white font-bold">Impressão Otimizada</h3>
              <p className="text-sm text-slate-400">Todos os termos seguem o layout padrão Anytime — preencha e imprima em A4.</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="px-4 py-2 bg-slate-700/50 rounded-xl text-slate-300 text-[10px] font-bold uppercase border border-slate-600">A4 Layout</div>
            <div className="px-4 py-2 bg-slate-700/50 rounded-xl text-slate-300 text-[10px] font-bold uppercase border border-slate-600">3 Modelos</div>
          </div>
        </div>
      </div>
    </div>
  );
}

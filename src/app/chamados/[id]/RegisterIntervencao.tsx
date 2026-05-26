"use client";

import { useState, useTransition } from "react";
import { addIntervencao, updateIntervencao } from "@/app/actions/os";
import { autoCalculateDeslocamento } from "@/app/actions/maps.actions";
import { useRouter } from "next/navigation";
import { Plus, Clock, FileText, Car, MapPin, X, Loader2, CheckCircle2, Wrench, CalendarDays, Pencil, Save } from "lucide-react";

interface Intervencao {
  co_seq_intervencao: number;
  co_funcionario: number;
  co_veiculo?: number | null;
  dt_intervencao: string;
  hr_inicio?: string | null;
  hr_fim?: string | null;
  ds_observacao?: string | null;
  nu_deslocamento?: number | null;
  funcionario?: { pessoa?: { no_pessoa: string } };
  veiculo?: { ds_marca?: string | null; ds_modelo: string } | null;
}

interface Props {
  osId: number;
  techId: number | null;
  tecnicos: { co_seq_funcionario: number; pessoa?: { no_pessoa: string } }[];
  veiculos: { co_seq_veiculo: number; ds_marca?: string | null; ds_modelo: string }[];
  osDataInicio: string | null;
  intervencoes: Intervencao[];
}

const inputClass = "w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all";
const labelClass = "text-[10px] text-neutral-500 uppercase tracking-wider font-bold flex items-center gap-1.5";

export function RegisterIntervencao({ osId, techId, tecnicos, veiculos, osDataInicio, intervencoes }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];
  const minDateStr = osDataInicio ? osDataInicio.split("T")[0] : "";

  const emptyForm = {
    co_funcionario: techId ? String(techId) : "",
    dt_atendimento: todayStr,
    hr_inicio: "",
    hr_fim: "",
    ds_observacao: "",
    nu_deslocamento: "",
    co_veiculo: "",
  };

  const [form, setForm] = useState(emptyForm);
  const [editForm, setEditForm] = useState(emptyForm);
  
  // File state
  const [anexoFile, setAnexoFile] = useState<File | null>(null);

  function resetForm() {
    setForm({
      ...emptyForm,
      dt_atendimento: new Date().toISOString().split("T")[0],
    });
    setAnexoFile(null);
  }

  function showFeedback(type: "success" | "error", msg: string, duration = 4000) {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), duration);
  }

  function validateDateAndTime(formData: typeof form): string | null {
    if (!formData.dt_atendimento) return "Informe a data do atendimento.";

    const now = new Date();
    const currentDateStr = now.toISOString().split("T")[0];
    const selectedDate = formData.dt_atendimento;

    if (minDateStr && selectedDate < minDateStr) {
      return "A data do atendimento não pode ser anterior à data de abertura do chamado.";
    }
    if (selectedDate > currentDateStr) {
      return "A data do atendimento não pode ser posterior à data atual.";
    }
    if (selectedDate === currentDateStr) {
      const currentTimeStr = now.toTimeString().slice(0, 5);
      if (formData.hr_inicio && formData.hr_inicio > currentTimeStr) {
        return "O horário de início não pode ser posterior ao horário atual.";
      }
      if (formData.hr_fim && formData.hr_fim > currentTimeStr) {
        return "O horário de fim não pode ser posterior ao horário atual.";
      }
    }
    return null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.co_funcionario) {
      showFeedback("error", "Selecione o técnico responsável.", 3000);
      return;
    }

    const dateError = validateDateAndTime(form);
    if (dateError) {
      showFeedback("error", dateError);
      return;
    }

    const fd = new FormData();
    fd.append("co_ordem_servico", String(osId));
    fd.append("co_funcionario", form.co_funcionario);
    fd.append("dt_atendimento", form.dt_atendimento);
    fd.append("hr_inicio", form.hr_inicio);
    fd.append("hr_fim", form.hr_fim);
    fd.append("ds_observacao", form.ds_observacao);
    fd.append("nu_deslocamento", form.nu_deslocamento);
    if (form.co_veiculo) fd.append("co_veiculo", form.co_veiculo);
    if (anexoFile) fd.append("anexo", anexoFile);

    startTransition(async () => {
      const res = await addIntervencao(fd);
      if (res.success) {
        showFeedback("success", "Intervenção registrada com sucesso!");
        resetForm();
        setOpen(false);
        router.refresh();
      } else {
        showFeedback("error", res.error || "Erro ao registrar.");
      }
    });
  }

  function startEditing(i: Intervencao) {
    setEditingId(i.co_seq_intervencao);
    setEditForm({
      co_funcionario: String(i.co_funcionario),
      dt_atendimento: i.dt_intervencao.split("T")[0],
      hr_inicio: i.hr_inicio || "",
      hr_fim: i.hr_fim || "",
      ds_observacao: i.ds_observacao || "",
      nu_deslocamento: i.nu_deslocamento != null ? String(i.nu_deslocamento) : "",
      co_veiculo: i.co_veiculo != null ? String(i.co_veiculo) : "",
    });
  }

  function cancelEditing() {
    setEditingId(null);
  }

  function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;

    if (!editForm.co_funcionario) {
      showFeedback("error", "Selecione o técnico responsável.", 3000);
      return;
    }

    const dateError = validateDateAndTime(editForm);
    if (dateError) {
      showFeedback("error", dateError);
      return;
    }

    const fd = new FormData();
    fd.append("co_seq_intervencao", String(editingId));
    fd.append("co_funcionario", editForm.co_funcionario);
    fd.append("dt_atendimento", editForm.dt_atendimento);
    fd.append("hr_inicio", editForm.hr_inicio);
    fd.append("hr_fim", editForm.hr_fim);
    fd.append("ds_observacao", editForm.ds_observacao);
    fd.append("nu_deslocamento", editForm.nu_deslocamento);
    if (editForm.co_veiculo) fd.append("co_veiculo", editForm.co_veiculo);

    startTransition(async () => {
      const res = await updateIntervencao(fd);
      if (res.success) {
        showFeedback("success", "Intervenção atualizada com sucesso!");
        setEditingId(null);
        router.refresh();
      } else {
        showFeedback("error", res.error || "Erro ao atualizar.");
      }
    });
  }

  const update = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }));
  const updateEdit = (field: string, value: string) => setEditForm(prev => ({ ...prev, [field]: value }));

  function renderFormFields(
    data: typeof form,
    updater: (field: string, value: string) => void,
    isEdit: boolean,
  ) {
    return (
      <>
        {/* Técnico */}
        <div className="space-y-1.5">
          <label className={labelClass}>
            <FileText className="w-3 h-3" /> Técnico Executante
          </label>
          <select
            value={data.co_funcionario}
            onChange={e => updater("co_funcionario", e.target.value)}
            className={inputClass}
            required
          >
            <option value="">Selecionar técnico...</option>
            {tecnicos.map(t => (
              <option key={t.co_seq_funcionario} value={t.co_seq_funcionario}>
                {t.pessoa?.no_pessoa || `Funcionário #${t.co_seq_funcionario}`}
              </option>
            ))}
          </select>
        </div>

        {/* Data do Atendimento */}
        <div className="space-y-1.5">
          <label className={labelClass}>
            <CalendarDays className="w-3 h-3" /> Data do Atendimento
          </label>
          <input
            type="date"
            value={data.dt_atendimento}
            onChange={e => updater("dt_atendimento", e.target.value)}
            min={minDateStr}
            max={todayStr}
            className={`${inputClass} [color-scheme:dark]`}
            required
          />
          {minDateStr && (
            <p className="text-[9px] text-neutral-600 mt-0.5">
              Período válido: {new Date(minDateStr + "T12:00:00").toLocaleDateString("pt-BR")} até {new Date(todayStr + "T12:00:00").toLocaleDateString("pt-BR")}
            </p>
          )}
        </div>

        {/* Horários */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className={labelClass}>
              <Clock className="w-3 h-3" /> Hora Início
            </label>
            <input
              type="time"
              value={data.hr_inicio}
              onChange={e => updater("hr_inicio", e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>
              <Clock className="w-3 h-3" /> Hora Fim
            </label>
            <input
              type="time"
              value={data.hr_fim}
              onChange={e => updater("hr_fim", e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Observação */}
        <div className="space-y-1.5">
          <label className={labelClass}>
            <FileText className="w-3 h-3" /> Descrição do Trabalho Realizado
          </label>
          <textarea
            value={data.ds_observacao}
            onChange={e => updater("ds_observacao", e.target.value)}
            rows={3}
            className={`${inputClass} resize-none`}
            placeholder="Descreva o serviço realizado..."
          />
        </div>

        {/* KM + Veículo */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className={labelClass}>
                <MapPin className="w-3 h-3" /> Deslocamento (KM)
              </label>
              <button
                type="button"
                onClick={async () => {
                  if (!data.co_funcionario) return showFeedback("error", "Selecione o técnico primeiro.");
                  setFeedback({ type: "success", msg: "Calculando rota..." });
                  const res = await autoCalculateDeslocamento(parseInt(data.co_funcionario), osId);
                  if (res.success) {
                    updater("nu_deslocamento", String(res.distanceKm));
                    showFeedback("success", "KM calculado automaticamente.");
                  } else {
                    showFeedback("error", res.error || "Não foi possível calcular o KM.");
                  }
                }}
                className="text-[10px] text-emerald-500 font-bold hover:underline"
              >
                Auto Calcular
              </button>
            </div>
            <input
              type="number"
              min="0"
              value={data.nu_deslocamento}
              onChange={e => updater("nu_deslocamento", e.target.value)}
              className={inputClass}
              placeholder="0"
            />
          </div>
          <div className="space-y-1.5">
            <label className={labelClass}>
              <Car className="w-3 h-3" /> Veículo
            </label>
            <select
              value={data.co_veiculo}
              onChange={e => updater("co_veiculo", e.target.value)}
              className={inputClass}
            >
              <option value="">Nenhum</option>
              {veiculos.map(v => (
                <option key={v.co_seq_veiculo} value={v.co_seq_veiculo}>
                  {v.ds_marca ? `${v.ds_marca} ${v.ds_modelo}` : v.ds_modelo}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Anexo de Imagem */}
        {!isEdit && (
          <div className="space-y-1.5">
            <label className={labelClass}>
              <FileText className="w-3 h-3" /> Anexar Comprovante / Foto (Opcional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={e => {
                if (e.target.files && e.target.files[0]) {
                  setAnexoFile(e.target.files[0]);
                }
              }}
              className={`${inputClass} !py-1.5 file:mr-4 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-emerald-500/20 file:text-emerald-300 hover:file:bg-emerald-500/30 cursor-pointer`}
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={isPending}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all uppercase tracking-wider"
          >
            {isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isEdit ? (
              <Save className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {isPending ? "Salvando..." : isEdit ? "Salvar Alterações" : "Confirmar Intervenção"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isEdit) {
                cancelEditing();
              } else {
                setOpen(false);
                resetForm();
              }
            }}
            className="px-5 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold rounded-xl transition-all uppercase tracking-wider"
          >
            Cancelar
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="space-y-4">
      {/* Feedback toast */}
      {feedback && (
        <div className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border animate-in fade-in slide-in-from-top-2 duration-300 ${
          feedback.type === "success"
            ? "bg-emerald-950/80 border-emerald-700/40 text-emerald-300"
            : "bg-red-950/80 border-red-700/40 text-red-300"
        }`}>
          {feedback.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
          {feedback.msg}
        </div>
      )}

      {/* Toggle button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-all uppercase tracking-wider shadow-lg shadow-emerald-600/20 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" />
          Registrar Intervenção
        </button>
      )}

      {/* New Intervention Form */}
      {open && (
        <div className="bg-neutral-950 border border-neutral-700/60 rounded-2xl p-5 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
              <Wrench className="w-4 h-4" />
              Nova Intervenção
            </h4>
            <button onClick={() => { setOpen(false); resetForm(); }} className="p-1 rounded-lg text-neutral-500 hover:text-white hover:bg-neutral-800 transition-all">
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {renderFormFields(form, update, false)}
          </form>
        </div>
      )}

      {/* Existing Interventions List */}
      {intervencoes.length > 0 ? (
        <div className="space-y-3 max-h-[500px] overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: '#333 transparent' }}>
          {intervencoes.map((i) => (
            <div key={i.co_seq_intervencao}>
              {editingId === i.co_seq_intervencao ? (
                /* Edit form inline */
                <div className="bg-neutral-950 border border-amber-600/40 rounded-xl p-5 space-y-4 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-amber-400 uppercase tracking-widest flex items-center gap-2">
                      <Pencil className="w-3.5 h-3.5" />
                      Editando Intervenção
                    </h4>
                    <button onClick={cancelEditing} className="p-1 rounded-lg text-neutral-500 hover:text-white hover:bg-neutral-800 transition-all">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <form onSubmit={handleEditSubmit} className="space-y-4">
                    {renderFormFields(editForm, updateEdit, true)}
                  </form>
                </div>
              ) : (
                /* Display mode */
                <div className="bg-neutral-800/50 border border-neutral-700/50 rounded-xl p-4 space-y-1.5 group">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-bold text-white">{i.funcionario?.pessoa?.no_pessoa || 'Técnico'}</p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-neutral-500 font-mono">
                        {new Date(i.dt_intervencao).toLocaleDateString('pt-BR')}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditing(i)}
                        className="p-1.5 rounded-lg text-neutral-600 hover:text-amber-400 hover:bg-neutral-700/60 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title="Editar intervenção"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-neutral-400">{i.hr_inicio || '--:--'} → {i.hr_fim || '--:--'}</p>
                  {i.ds_observacao && <p className="text-xs text-neutral-300 leading-relaxed">{i.ds_observacao}</p>}
                  {(i.nu_deslocamento ?? 0) > 0 && (
                    <p className="text-[10px] text-neutral-500">📍 {i.nu_deslocamento} km</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-neutral-600 text-center py-4 uppercase tracking-wider">Nenhuma intervenção registrada</p>
      )}
    </div>
  );
}

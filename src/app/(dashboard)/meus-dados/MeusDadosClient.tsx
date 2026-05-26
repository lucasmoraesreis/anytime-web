"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Building2,
  Shield,
  Trash2,
  Plus,
  Save,
  Loader2,
  Check,
  Fingerprint,
  Briefcase,
  Clock,
  Palette,
} from "lucide-react";
import { updateMyData, addMyPhone, deleteMyPhone, updateMyTheme } from "@/app/actions/mydata";
import { useTheme } from "next-themes";

interface PhoneData {
  co_seq_telefone: number;
  nu_ddd: string | null;
  nu_telefone: string;
  tipo: string;
}

interface FuncionarioData {
  co_seq_funcionario: number;
  tp_funcionario: string;
  nu_salario_base: string | null;
  st_ativo: string;
  tipo: string | null;
}

interface EmpresaData {
  co_seq_pessoa_juridica: number;
  no_razao_social: string;
  no_fantasia: string | null;
  nu_cnpj: string;
}

interface UsuarioData {
  co_seq_usuario: number;
  ds_login: string;
  st_ativo: string;
  ds_tema: string | null;
  ds_cor: string | null;
  empresas: EmpresaData[];
}

interface UserData {
  co_seq_pessoa: number;
  no_pessoa: string;
  nu_cpf: string | null;
  ds_email: string | null;
  dt_cadastro: string | null;
  telefones: PhoneData[];
  funcionario: FuncionarioData | null;
  usuario: UsuarioData | null;
  sessionRole: string;
  sessionIsAdmin: boolean;
}

interface TipoTelefone {
  co_seq_tipo_telefone: number;
  ds_tipo_telefone: string;
}

interface Props {
  userData: UserData;
  tiposTelefone: TipoTelefone[];
}

export function MeusDadosClient({ userData, tiposTelefone }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [themeSaveSuccess, setThemeSaveSuccess] = useState(false);
  const { setTheme } = useTheme();

  // Personal data form
  const [nome, setNome] = useState(userData.no_pessoa);
  const [cpf, setCpf] = useState(userData.nu_cpf || "");
  const [email, setEmail] = useState(userData.ds_email || "");

  // Add phone form
  const [showAddPhone, setShowAddPhone] = useState(false);
  const [phoneDDD, setPhoneDDD] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [phoneType, setPhoneType] = useState(
    tiposTelefone[0]?.co_seq_tipo_telefone?.toString() || ""
  );

  // Theme & Appearance
  const [selectedTheme, setSelectedTheme] = useState(userData.usuario?.ds_tema || "dark");
  const [selectedColor, setSelectedColor] = useState(userData.usuario?.ds_cor || "indigo");

  const colorOptions = [
    { label: "Indigo", value: "indigo", bg: "bg-indigo-500" },
    { label: "Emerald", value: "emerald", bg: "bg-emerald-500" },
    { label: "Rose", value: "rose", bg: "bg-rose-500" },
    { label: "Amber", value: "amber", bg: "bg-amber-500" },
    { label: "Blue", value: "blue", bg: "bg-blue-500" },
    { label: "Purple", value: "purple", bg: "bg-purple-500" },
  ];

  const handleSaveTheme = () => {
    startTransition(async () => {
      const result = await updateMyTheme(selectedTheme, selectedColor);
      if (result.success) {
        setTheme(selectedTheme);
        setThemeSaveSuccess(true);
        setTimeout(() => setThemeSaveSuccess(false), 3000);
        router.refresh(); // Will force layout to reload server session
      }
    });
  };

  const handleSavePersonal = () => {
    const formData = new FormData();
    formData.append("no_pessoa", nome);
    formData.append("nu_cpf", cpf);
    formData.append("ds_email", email);

    startTransition(async () => {
      const result = await updateMyData(formData);
      if (result.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        router.refresh();
      }
    });
  };

  const handleAddPhone = () => {
    if (!phoneNumber || !phoneType) return;

    const formData = new FormData();
    formData.append("nu_ddd", phoneDDD);
    formData.append("nu_telefone", phoneNumber);
    formData.append("co_tipo_telefone", phoneType);

    startTransition(async () => {
      const result = await addMyPhone(formData);
      if (result.success) {
        setPhoneDDD("");
        setPhoneNumber("");
        setShowAddPhone(false);
        router.refresh();
      }
    });
  };

  const handleDeletePhone = (phoneId: number) => {
    startTransition(async () => {
      await deleteMyPhone(phoneId);
      router.refresh();
    });
  };

  const formatCPF = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9)
      return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  };

  const roleLabel = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "Administrador";
      case "TECHNICIAN":
        return "Técnico";
      case "CLIENT":
        return "Cliente";
      default:
        return role;
    }
  };

  return (
    <div className="space-y-6">
      {/* ═══════════ DADOS PESSOAIS CARD ═══════════ */}
      <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
        <div className="p-6 border-b border-neutral-700/50 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
            <User className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Dados Pessoais
            </h2>
            <p className="text-xs text-neutral-500">
              Informações básicas de cadastro
            </p>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Nome Completo */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1">
              Nome Completo
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
            />
          </div>

          {/* CPF + Email Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-1.5">
                <Fingerprint className="w-3 h-3" />
                CPF
              </label>
              <input
                type="text"
                value={cpf}
                onChange={(e) => setCpf(formatCPF(e.target.value))}
                placeholder="000.000.000-00"
                className="w-full bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-4 py-3 text-sm text-white font-mono placeholder-neutral-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1 flex items-center gap-1.5">
                <Mail className="w-3 h-3" />
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@exemplo.com"
                className="w-full bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 transition-all"
              />
            </div>
          </div>

          {/* Data de Cadastro (read-only) */}
          {userData.dt_cadastro && (
            <div className="flex items-center gap-2 text-xs text-neutral-500">
              <Clock className="w-3.5 h-3.5" />
              <span>
                Cadastrado em:{" "}
                {new Date(userData.dt_cadastro).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          )}

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <button
              onClick={handleSavePersonal}
              disabled={isPending}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                saveSuccess
                  ? "bg-emerald-500 text-black"
                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
              }`}
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : saveSuccess ? (
                <Check className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isPending
                ? "Salvando..."
                : saveSuccess
                ? "Salvo com sucesso!"
                : "Gravar Alterações"}
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════ TELEFONES CARD ═══════════ */}
      <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
        <div className="p-6 border-b border-neutral-700/50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
              <Phone className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Telefones
              </h2>
              <p className="text-xs text-neutral-500">
                Telefones cadastrados no sistema
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowAddPhone(!showAddPhone)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar
          </button>
        </div>

        {/* Add Phone Form */}
        {showAddPhone && (
          <div className="p-6 border-b border-neutral-700/30 bg-neutral-800/20">
            <div className="flex items-end gap-3">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em]">
                  DDD
                </label>
                <input
                  type="text"
                  value={phoneDDD}
                  onChange={(e) =>
                    setPhoneDDD(e.target.value.replace(/\D/g, "").slice(0, 3))
                  }
                  placeholder="021"
                  className="w-20 bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-3 py-2.5 text-sm text-white font-mono text-center placeholder-neutral-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all"
                />
              </div>
              <div className="flex-1 space-y-1.5">
                <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em]">
                  Telefone
                </label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) =>
                    setPhoneNumber(
                      e.target.value.replace(/\D/g, "").slice(0, 11)
                    )
                  }
                  placeholder="999999999"
                  className="w-full bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-4 py-2.5 text-sm text-white font-mono placeholder-neutral-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all"
                />
              </div>
              <div className="flex-1 space-y-1.5">
                <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em]">
                  Tipo
                </label>
                <select
                  value={phoneType}
                  onChange={(e) => setPhoneType(e.target.value)}
                  className="w-full bg-neutral-800/60 border border-neutral-700/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all"
                >
                  <option value="">Escolha o tipo</option>
                  {tiposTelefone.map((t) => (
                    <option key={t.co_seq_tipo_telefone} value={t.co_seq_tipo_telefone}>
                      {t.ds_tipo_telefone}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleAddPhone}
                disabled={isPending || !phoneNumber || !phoneType}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-500 text-white hover:bg-blue-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        )}

        {/* Phone Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-neutral-400 text-xs border-b border-neutral-700/50 bg-neutral-800/50 uppercase tracking-wider">
                <th className="p-4 pl-6 font-semibold w-16">Ord.</th>
                <th className="p-4 font-semibold">DDD</th>
                <th className="p-4 font-semibold">Telefone</th>
                <th className="p-4 font-semibold">Tipo</th>
                <th className="p-4 font-semibold w-20 text-center">Excluir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-700/30">
              {userData.telefones.length > 0 ? (
                userData.telefones.map((tel, idx) => (
                  <tr
                    key={tel.co_seq_telefone}
                    className="hover:bg-neutral-700/20 transition-colors group"
                  >
                    <td className="p-4 pl-6 text-sm font-mono text-neutral-500">
                      {idx + 1}
                    </td>
                    <td className="p-4 text-sm font-mono text-neutral-300">
                      {tel.nu_ddd || "—"}
                    </td>
                    <td className="p-4 text-sm font-mono text-white font-semibold">
                      {tel.nu_telefone}
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {tel.tipo}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleDeletePhone(tel.co_seq_telefone)}
                        disabled={isPending}
                        className="p-2 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={5}
                    className="p-8 text-center text-neutral-500 text-sm italic"
                  >
                    Sem Telefones Cadastrados!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═══════════ APARÊNCIA / TEMA CARD ═══════════ */}
      <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
        <div className="p-6 border-b border-neutral-700/50 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <Palette className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Aparência do Sistema
            </h2>
            <p className="text-xs text-neutral-500">
              Personalize as cores e o layout da sua conta
            </p>
          </div>
        </div>
        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Tema Claro / Escuro */}
            <div className="space-y-4">
              <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1">
                Modo Visual
              </label>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setSelectedTheme("light")}
                  className={`flex-1 py-3 px-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                    selectedTheme === "light"
                      ? "border-emerald-500 bg-emerald-500/10 text-white"
                      : "border-neutral-700/50 bg-neutral-800/40 text-neutral-400 hover:bg-neutral-700/50"
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-white border border-neutral-300" />
                  <span className="text-sm font-bold">Modo Claro</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTheme("dark")}
                  className={`flex-1 py-3 px-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                    selectedTheme === "dark"
                      ? "border-emerald-500 bg-emerald-500/10 text-white"
                      : "border-neutral-700/50 bg-neutral-800/40 text-neutral-400 hover:bg-neutral-700/50"
                  }`}
                >
                  <div className="w-6 h-6 rounded-full bg-neutral-900 border border-neutral-700" />
                  <span className="text-sm font-bold">Modo Escuro</span>
                </button>
              </div>
            </div>

            {/* Accent Color */}
            <div className="space-y-4">
              <label className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] ml-1">
                Cor de Destaque
              </label>
              <div className="grid grid-cols-3 gap-3">
                {colorOptions.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => setSelectedColor(color.value)}
                    className={`h-12 rounded-xl flex items-center justify-center border transition-all ${
                      selectedColor === color.value
                        ? "border-white scale-105 shadow-lg relative bg-white/5"
                        : "border-transparent hover:bg-white/5"
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full shadow-inner ${color.bg}`} />
                    {selectedColor === color.value && (
                      <div className="absolute inset-0 border-2 border-emerald-400/50 rounded-xl" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-neutral-700/50">
            <button
              onClick={handleSaveTheme}
              disabled={isPending}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-all ${
                themeSaveSuccess
                  ? "bg-emerald-500 text-black"
                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
              }`}
            >
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : themeSaveSuccess ? (
                <Check className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {isPending
                ? "Salvando..."
                : themeSaveSuccess
                ? "Aparência Salva!"
                : "Aplicar e Salvar"}
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════ INFO DO FUNCIONÁRIO (se existir) ═══════════ */}
      {userData.funcionario && (
        <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
          <div className="p-6 border-b border-neutral-700/50 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
              <Briefcase className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Dados de Funcionário
              </h2>
              <p className="text-xs text-neutral-500">
                Informações profissionais vinculadas
              </p>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoCard
                label="Matrícula"
                value={`#${userData.funcionario.co_seq_funcionario}`}
              />
              <InfoCard
                label="Tipo Funcionário"
                value={userData.funcionario.tipo || "Não definido"}
              />
              <InfoCard
                label="Status"
                value={
                  userData.funcionario.st_ativo === "S" ? "Ativo" : "Inativo"
                }
                valueClass={
                  userData.funcionario.st_ativo === "S"
                    ? "text-emerald-400"
                    : "text-red-400"
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* ═══════════ INFO DO USUÁRIO / LOGIN ═══════════ */}
      {userData.usuario && (
        <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
          <div className="p-6 border-b border-neutral-700/50 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
              <Shield className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Dados da Conta
              </h2>
              <p className="text-xs text-neutral-500">
                Login, perfil e permissões
              </p>
            </div>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <InfoCard label="Login" value={userData.usuario.ds_login} />
              <InfoCard
                label="Perfil de Acesso"
                value={roleLabel(userData.sessionRole)}
                valueClass={
                  userData.sessionIsAdmin
                    ? "text-amber-400"
                    : "text-purple-400"
                }
              />
              <InfoCard
                label="Status"
                value={
                  userData.usuario.st_ativo === "S" ? "Ativo" : "Inativo"
                }
                valueClass={
                  userData.usuario.st_ativo === "S"
                    ? "text-emerald-400"
                    : "text-red-400"
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* ═══════════ EMPRESAS VINCULADAS ═══════════ */}
      {userData.usuario && userData.usuario.empresas.length > 0 && (
        <div className="bg-neutral-800/30 rounded-3xl border border-neutral-700/50 overflow-hidden backdrop-blur-md shadow-2xl">
          <div className="p-6 border-b border-neutral-700/50 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 flex items-center justify-center border border-pink-500/20">
              <Building2 className="w-5 h-5 text-pink-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Empresas Vinculadas
              </h2>
              <p className="text-xs text-neutral-500">
                Pessoas jurídicas associadas ao seu acesso
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-neutral-400 text-xs border-b border-neutral-700/50 bg-neutral-800/50 uppercase tracking-wider">
                  <th className="p-4 pl-6 font-semibold">Razão Social</th>
                  <th className="p-4 font-semibold">Fantasia</th>
                  <th className="p-4 font-semibold">CNPJ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-700/30">
                {userData.usuario.empresas.map((emp) => (
                  <tr
                    key={emp.co_seq_pessoa_juridica}
                    className="hover:bg-neutral-700/20 transition-colors"
                  >
                    <td className="p-4 pl-6 text-sm font-semibold text-white">
                      {emp.no_razao_social}
                    </td>
                    <td className="p-4 text-sm text-neutral-300">
                      {emp.no_fantasia || "—"}
                    </td>
                    <td className="p-4 text-sm font-mono text-neutral-400">
                      {emp.nu_cnpj}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({
  label,
  value,
  valueClass = "text-white",
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-neutral-800/40 border border-neutral-700/30 rounded-xl p-4">
      <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.15em] mb-1">
        {label}
      </p>
      <p className={`text-sm font-bold ${valueClass}`}>{value}</p>
    </div>
  );
}

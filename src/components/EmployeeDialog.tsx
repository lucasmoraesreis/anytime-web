'use client';

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { User, Briefcase, DollarSign, Mail, Hash, Car, Fuel, Gauge } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { updateFuncionarioFull } from "@/app/actions/funcionario.actions";

const employeeSchema = z.object({
  no_pessoa: z.string().min(3, "Nome completo é obrigatório"),
  nu_cpf: z.string().optional(),
  ds_email: z.string().email("E-mail inválido").optional().or(z.literal('')),
  tp_funcionario: z.enum(["E", "F"]).default("F"), 
  nu_salario_base: z.string().optional(),
  st_ativo: z.enum(["S", "N"]).default("S"),
  st_veiculo_proprio: z.enum(["S", "N"]).default("N"),
  ds_modelo_veiculo_proprio: z.string().optional(),
  nu_consumo_veiculo_proprio: z.string().optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

interface EmployeeDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  employee?: any;
  onSaved?: () => void;
}

export function EmployeeDialog({ isOpen, onOpenChange, employee, onSaved }: EmployeeDialogProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      no_pessoa: "",
      nu_cpf: "",
      ds_email: "",
      tp_funcionario: "F",
      nu_salario_base: "0,00",
      st_ativo: "S",
      st_veiculo_proprio: "N",
      ds_modelo_veiculo_proprio: "",
      nu_consumo_veiculo_proprio: "",
    },
  });

  const possuiVeiculo = form.watch("st_veiculo_proprio") === "S";

  useEffect(() => {
    if (employee) {
      form.reset({
        no_pessoa: employee.pessoa?.no_pessoa || "",
        nu_cpf: employee.pessoa?.nu_cpf || "",
        ds_email: employee.pessoa?.ds_email || "",
        tp_funcionario: employee.tp_funcionario || "F",
        nu_salario_base: employee.nu_salario_base?.toString() || "0,00",
        st_ativo: employee.st_ativo || "S",
        st_veiculo_proprio: employee.st_veiculo_proprio || "N",
        ds_modelo_veiculo_proprio: employee.ds_modelo_veiculo_proprio || "",
        nu_consumo_veiculo_proprio: employee.nu_consumo_veiculo_proprio?.toString() || "",
      });
    }
  }, [employee, form, isOpen]);

  const onSubmit = async (values: EmployeeFormValues) => {
    if (!employee?.co_seq_funcionario) {
      toast({ title: "Erro", description: "Funcionário não identificado.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.set("no_pessoa", values.no_pessoa);
      formData.set("nu_cpf", values.nu_cpf || "");
      formData.set("ds_email", values.ds_email || "");
      formData.set("tp_funcionario", values.tp_funcionario);
      formData.set("st_ativo", values.st_ativo);
      formData.set("st_veiculo_proprio", values.st_veiculo_proprio);
      if (values.st_veiculo_proprio === "S") {
        formData.set("ds_modelo_veiculo_proprio", values.ds_modelo_veiculo_proprio || "");
        formData.set("nu_consumo_veiculo_proprio", values.nu_consumo_veiculo_proprio || "");
      }

      const res: any = await updateFuncionarioFull(employee.co_seq_funcionario, formData);
      if (res.success) {
        toast({ title: "Salvo", description: "Dados do veículo atualizados com sucesso." });
        onSaved?.();
        onOpenChange(false);
      } else {
        toast({ title: "Erro", description: res.error, variant: "destructive" });
      }
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="glass-modal max-w-5xl border-primary/20 p-0 overflow-hidden shadow-2xl rounded-[40px]">
        <DialogHeader className="p-10 pb-8 relative text-left border-b border-white/5 bg-white/[0.02]">
          <div className="flex flex-col">
            <DialogTitle className="text-4xl font-black tracking-tighter flex items-center gap-4">
              <span className="text-foreground uppercase text-3d">TÉCNICO</span>
              <span className="text-primary uppercase text-3d">SQL DATA</span>
            </DialogTitle>
            <p className="text-[10px] font-black text-primary/60 uppercase tracking-[0.5em] mt-4">
              ESPELHAMENTO TB_FUNCIONARIO (1:1 DATA BINDING)
            </p>
          </div>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 pt-8 space-y-12 overflow-y-auto max-h-[75vh] custom-scrollbar">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
              <div className="space-y-10">
                <h3 className="text-[12px] font-black text-primary uppercase tracking-[0.4em] flex items-center gap-3 border-b border-white/5 pb-4">
                  <User size={18} /> Identificação Civil (tb_pessoa)
                </h3>
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="no_pessoa"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Nome Completo (no_pessoa)</FormLabel>
                        <FormControl><Input {...field} className="modern-input" readOnly /></FormControl>
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="nu_cpf"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">CPF (nu_cpf)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                              <Input {...field} className="modern-input !pl-12" readOnly />
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="ds_email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">E-mail (ds_email)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                              <Input {...field} className="modern-input !pl-12" readOnly />
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-10">
                <h3 className="text-[12px] font-black text-primary uppercase tracking-[0.4em] flex items-center gap-3 border-b border-white/5 pb-4">
                  <Briefcase size={18} /> Vínculo (tb_funcionario)
                </h3>
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="tp_funcionario"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Tipo (tp_funcionario)</FormLabel>
                          <FormControl><Input value={field.value === 'E' ? 'Efetivo' : 'Externo'} className="modern-input" readOnly /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="nu_salario_base"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Salário (nu_salario_base)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                              <Input {...field} className="modern-input !pl-12" readOnly />
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="st_ativo"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-4 bg-white/5 px-6 py-4 rounded-2xl border border-white/5 h-[52px]">
                        <FormControl>
                          <Switch 
                            checked={field.value === "S"} 
                            disabled
                            className="data-[state=checked]:bg-primary" 
                          />
                        </FormControl>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Colaborador Ativo? (st_ativo)</span>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* SEÇÃO VEÍCULO PRÓPRIO */}
            <div className="space-y-8 pt-4">
              <h3 className="text-[12px] font-black text-emerald-400 uppercase tracking-[0.4em] flex items-center gap-3 border-b border-emerald-500/20 pb-4">
                <Car size={18} /> Veículo Próprio (Deslocamento / Reembolso KM)
              </h3>

              <FormField
                control={form.control}
                name="st_veiculo_proprio"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-4 bg-emerald-500/5 px-6 py-5 rounded-2xl border border-emerald-500/15 transition-all">
                    <FormControl>
                      <Switch 
                        checked={field.value === "S"} 
                        onCheckedChange={(checked) => field.onChange(checked ? "S" : "N")}
                        className="data-[state=checked]:bg-emerald-500" 
                      />
                    </FormControl>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-black text-white uppercase tracking-widest">Possui Veículo Próprio?</span>
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                        {field.value === "S" ? "SIM — Campos de modelo e consumo habilitados" : "NÃO — Sem reembolso de KM"}
                      </span>
                    </div>
                  </FormItem>
                )}
              />

              <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-500 ${possuiVeiculo ? 'opacity-100 max-h-[300px]' : 'opacity-30 max-h-[300px] pointer-events-none'}`}>
                <FormField
                  control={form.control}
                  name="ds_modelo_veiculo_proprio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black text-emerald-400/70 uppercase tracking-widest ml-2">
                        Modelo do Veículo
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Car className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
                          <Input 
                            {...field} 
                            placeholder="Ex: Honda Civic 2022" 
                            className="modern-input !pl-12 !border-emerald-500/20 focus:!border-emerald-500/50" 
                          />
                        </div>
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nu_consumo_veiculo_proprio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black text-emerald-400/70 uppercase tracking-widest ml-2">
                        Consumo (Km/L)
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Gauge className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-400" />
                          <Input 
                            {...field} 
                            type="number"
                            step="0.1"
                            placeholder="Ex: 12.5" 
                            className="modern-input !pl-12 !border-emerald-500/20 focus:!border-emerald-500/50" 
                          />
                        </div>
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className="flex justify-end gap-6 pt-10 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => onOpenChange(false)} 
                className="modern-btn-outline-red h-16 flex-1 text-[11px]"
              >
                FECHAR FICHA SQL
              </button>
              <button 
                type="submit" 
                disabled={saving}
                className="modern-btn-primary h-16 flex-1 text-[11px] !bg-emerald-600 hover:!bg-emerald-500 disabled:opacity-50"
              >
                {saving ? "SALVANDO..." : "SALVAR VEÍCULO"}
              </button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { useEffect } from "react";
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
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useFirestore } from "@/firebase";
import { setDocumentNonBlocking, addDocumentNonBlocking } from "@/firebase/non-blocking-updates";

import { Building2, Mail, MapPin, CheckCircle2, X, Hash } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";

// Schema espelhado estritamente em tb_pessoa_juridica e tb_pessoa
const clientSchema = z.object({
  no_razao_social: z.string().min(2, "Razão Social é obrigatória"),
  nu_cnpj: z.string().optional(),
  nu_inscricao_estadual: z.string().optional(),
  st_fornecedor: z.enum(['S', 'N']).default('N'),
  ds_email: z.string().email("E-mail inválido").optional().or(z.literal('')),
  ds_endereco: z.string().min(2, "Endereço é obrigatório"),
  ds_bairro: z.string().optional(),
  nu_cep: z.string().optional(),
});

type ClientFormValues = z.infer<typeof clientSchema>;

interface ClientDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  client?: any;
}

export function ClientDialog({ isOpen, onOpenChange, client }: ClientDialogProps) {
  const db = useFirestore();
  const { toast } = useToast();
  
  const form = useForm<ClientFormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      no_razao_social: "",
      nu_cnpj: "",
      nu_inscricao_estadual: "",
      st_fornecedor: 'N',
      ds_email: "",
      ds_endereco: "",
      ds_bairro: "",
      nu_cep: "",
    },
  });

  useEffect(() => {
    if (client) {
      form.reset({
        no_razao_social: client.no_razao_social || "",
        nu_cnpj: client.nu_cnpj || "",
        nu_inscricao_estadual: client.nu_inscricao_estadual || "",
        st_fornecedor: client.st_fornecedor || 'N',
        ds_email: client.ds_email || "",
        ds_endereco: client.ds_endereco || "",
        ds_bairro: client.ds_bairro || "",
        nu_cep: client.nu_cep || "",
      });
    }
  }, [client, form, isOpen]);

  const onSubmit = (values: ClientFormValues) => {
    toast({ 
      title: "Arquitetura SQL", 
      description: "Operação bloqueada: Base em modo de rastro histórico.",
      variant: "destructive"
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="glass-modal max-w-5xl border-primary/20 p-0 overflow-hidden shadow-2xl rounded-[40px]">
        <DialogHeader className="p-10 pb-8 relative text-left border-b border-border/10 bg-white/[0.02]">
          <div className="flex flex-col">
            <DialogTitle className="text-4xl font-black tracking-tighter flex items-center gap-4">
              <span className="text-foreground uppercase text-3d">BASE</span>
              <span className="text-primary uppercase text-3d">CLIENTE SQL</span>
            </DialogTitle>
            <p className="text-[10px] font-black text-primary/60 uppercase tracking-[0.5em] mt-4">
              ESPELHAMENTO DBMANATUS (1:1 DATA BINDING)
            </p>
          </div>
          <button 
            onClick={() => onOpenChange(false)} 
            className="absolute top-10 right-10 text-foreground/40 hover:text-foreground transition-colors"
          >
            <X size={24} />
          </button>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 pt-8 space-y-12 overflow-y-auto max-h-[75vh] custom-scrollbar">
            
            <div className="space-y-8">
              <h3 className="text-[12px] font-black text-primary uppercase tracking-[0.4em] flex items-center gap-3 border-b border-border/10 pb-4">
                <Building2 size={18} /> Identificação (tb_pessoa_juridica)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-8">
                  <FormField
                    control={form.control}
                    name="no_razao_social"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Razão Social (no_razao_social)</FormLabel>
                        <FormControl>
                          <Input {...field} className="modern-input" readOnly />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="md:col-span-4">
                  <FormField
                    control={form.control}
                    name="nu_cnpj"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">CNPJ (nu_cnpj)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
                            <Input {...field} className="modern-input !pl-12" readOnly />
                          </div>
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-4">
                  <FormField
                    control={form.control}
                    name="nu_inscricao_estadual"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Insc. Estadual (nu_insc_est)</FormLabel>
                        <FormControl>
                          <Input {...field} className="modern-input" readOnly />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="md:col-span-4 flex items-end pb-2">
                  <FormField
                    control={form.control}
                    name="st_fornecedor"
                    render={({ field }) => (
                      <FormItem className="flex items-center gap-4 bg-white/5 px-6 py-4 rounded-2xl border border-white/5 w-full h-[52px]">
                        <FormControl>
                          <Switch 
                            checked={field.value === 'S'} 
                            disabled
                            className="data-[state=checked]:bg-primary" 
                          />
                        </FormControl>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Fornecedor? (st_forn)</span>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <h3 className="text-[12px] font-black text-primary uppercase tracking-[0.4em] flex items-center gap-3 border-b border-border/10 pb-4">
                <MapPin size={18} /> Logradouro (ds_endereco)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                <div className="md:col-span-8">
                  <FormField
                    control={form.control}
                    name="ds_endereco"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Endereço Completo</FormLabel>
                        <FormControl>
                          <Input {...field} className="modern-input" readOnly />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                <div className="md:col-span-4">
                  <FormField
                    control={form.control}
                    name="ds_bairro"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-2">Bairro (ds_bairro)</FormLabel>
                        <FormControl>
                          <Input {...field} className="modern-input" readOnly />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-6 pt-10 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => onOpenChange(false)}
                className="modern-btn-outline-red h-16 flex-1 text-[11px]"
              >
                FECHAR VISUALIZAÇÃO
              </button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}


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
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

import { CheckCircle2, X, Phone, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const lookupSchema = z.object({
  name: z.string().min(2, "O nome/descrição é obrigatório"),
  description: z.string().optional(),
  contact: z.string().optional(),
  hasWhatsApp: z.boolean().default(false),
});

type LookupFormValues = z.infer<typeof lookupSchema>;

interface LookupDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  collectionName: string;
  title: string;
  item?: any;
}

export function LookupDialog({ isOpen, onOpenChange, collectionName, title, item }: LookupDialogProps) {
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<LookupFormValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: {
      name: "",
      description: "",
      contact: "",
      hasWhatsApp: false,
    },
  });

  useEffect(() => {
    if (item) {
      form.reset({
        name: item.name || "",
        description: item.description || "",
        contact: item.contact || "",
        hasWhatsApp: item.hasWhatsApp || false,
      });
    } else {
      form.reset({
        name: "",
        description: "",
        contact: "",
        hasWhatsApp: false,
      });
    }
  }, [item, form, isOpen]);

  const onSubmit = (values: LookupFormValues) => {
    // TODO: Integrate with Prisma server action
    if (item?.id) {
      toast({
        title: "Parâmetro Atualizado",
        description: `O registro de ${title} foi modificado.`,
      });
    } else {
      toast({
        title: "Registro Gravado",
        description: `Novo item adicionado à categoria ${title}.`,
      });
    }
    onOpenChange(false);
  };

  if (!mounted) return null;

  const isTelefone = title.toLowerCase().includes('telefone');

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="glass-modal max-w-md p-0 overflow-hidden border-primary/20 shadow-2xl rounded-[40px]">
        <DialogHeader className="p-10 pb-6 relative text-left border-b border-border/10 bg-foreground/[0.02]">
          <div className="flex flex-col">
            <DialogTitle className="text-3xl font-black tracking-tighter flex items-center gap-3">
              <span className="text-foreground uppercase text-3d">NOVO</span>
              <span className="text-primary uppercase text-3d">{title}</span>
            </DialogTitle>
            <p className="text-[10px] font-black text-primary/60 uppercase tracking-[0.5em] mt-3">
              PARÂMETRO DE SISTEMA
            </p>
          </div>
          <button 
            onClick={() => onOpenChange(false)} 
            className="absolute top-10 right-10 text-foreground/40 hover:text-foreground transition-colors"
          >
            <X size={20} />
          </button>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 pt-6 space-y-8">
            <div className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[11px] font-black text-foreground/70 uppercase tracking-widest ml-1">Nome / Descrição</FormLabel>
                    <FormControl>
                      <Input {...field} className="modern-input" placeholder="Digite o identificador..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isTelefone && (
                <div className="grid grid-cols-1 gap-6 animate-in slide-in-from-left-4 duration-500">
                  <FormField
                    control={form.control}
                    name="contact"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[11px] font-black text-foreground/70 uppercase tracking-widest ml-1 flex items-center gap-2">
                          <Phone size={12} className="text-primary" /> Contato (Número)
                        </FormLabel>
                        <FormControl>
                          <Input {...field} className="modern-input" placeholder="(00) 00000-0000" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="hasWhatsApp"
                    render={({ field }) => (
                      <FormItem className="flex items-center justify-between p-4 bg-foreground/[0.03] rounded-2xl border border-border/10">
                        <div className="space-y-0.5">
                          <FormLabel className="text-[10px] font-black text-foreground/70 uppercase tracking-widest flex items-center gap-2">
                            <MessageSquare size={14} className="text-emerald-500" /> Possui WhatsApp?
                          </FormLabel>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[11px] font-black text-foreground/70 uppercase tracking-widest ml-1">Informações Técnicas</FormLabel>
                    <FormControl>
                      <Input {...field} className="modern-input" placeholder="Detalhes opcionais..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="flex justify-between items-center gap-6 pt-10 border-t border-border/10">
              <button 
                type="button" 
                onClick={() => onOpenChange(false)}
                className="modern-btn-outline-red h-16 flex-1 text-[10px]"
              >
                CANCELAR
              </button>
              <button 
                type="submit"
                className="modern-btn-primary h-16 flex-1 text-[10px]"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={24} />
                  <span>GRAVAR</span>
                </div>
              </button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

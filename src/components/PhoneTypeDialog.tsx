'use client';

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
import { Button } from "@/components/ui/button";

import { X } from "lucide-react";

const phoneTypeSchema = z.object({
  name: z.string().min(2, "Descrição é obrigatória"),
  description: z.string().optional(),
});

type PhoneTypeValues = z.infer<typeof phoneTypeSchema>;

interface PhoneTypeDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  phoneType?: any;
}

export function PhoneTypeDialog({ isOpen, onOpenChange, phoneType }: PhoneTypeDialogProps) {
  const form = useForm<PhoneTypeValues>({
    resolver: zodResolver(phoneTypeSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  useEffect(() => {
    if (phoneType) {
      form.reset(phoneType);
    } else {
      form.reset({
        name: "",
        description: "",
      });
    }
  }, [phoneType, form, isOpen]);

  const onSubmit = (values: PhoneTypeValues) => {
    onSave(values);
    onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border border-[#ccc] p-0 rounded-none bg-white">
        <DialogHeader className="bg-[#008000] text-white p-2 text-xs font-bold uppercase rounded-none relative">
          <DialogTitle className="text-white text-xs">
            {phoneType ? "Editar Tipo de Telefone" : "Novo Tipo de Telefone"}
          </DialogTitle>
          <button 
            onClick={() => onOpenChange(false)} 
            className="absolute right-2 top-2 text-white hover:text-yellow-300 transition-colors"
          >
            <X size={14} />
          </button>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-4 space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-bold">Descrição do Tipo:</FormLabel>
                  <FormControl>
                    <Input {...field} className="border border-[#ccc] h-8 rounded-none px-2" />
                  </FormControl>
                  <FormMessage className="text-[10px]" />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end gap-2 pt-4 border-t border-[#eee]">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                className="legacy-btn h-8 rounded-none"
              >
                Cancelar
              </Button>
              <Button 
                type="submit"
                className="bg-[#008000] hover:bg-green-800 text-white h-8 rounded-none font-bold uppercase text-[11px]"
              >
                Gravar Registro
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

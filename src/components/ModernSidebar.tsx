"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  Users,
  Settings,
  ClipboardList,
  BarChart3,
  ChevronDown,
  Smartphone,
  UserCog,
  Wrench,
  AlertCircle,
  FileText,
  LogOut,
  PlusCircle,
  FileCheck,
  Trash2,
  ShieldCheck,
  Car,
  Fuel,
  Database,
  Menu,
  X,
  MapPin,
  TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/firebase";
import Link from "next/link";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { AnytimeLogo } from "./AnytimeLogo";

interface ModernSidebarProps {
  activePage: string;
}

export function ModernSidebar({ activePage }: ModernSidebarProps) {
  const [openMenus, setOpenMenus] = useState<string[]>(['manutencao', 'os']);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const auth = useAuth();

  const toggleMenu = (menu: string) => {
    setOpenMenus(prev => prev.includes(menu) ? prev.filter(m => m !== menu) : [...prev, menu]);
  };

  const NavItem = ({ id, icon: Icon, label, sub = false, destructive = false }: { id: string, icon: any, label: string, sub?: boolean, destructive?: boolean }) => (
    <Link
      href={`?page=${id}`}
      onClick={() => setIsMobileOpen(false)}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-300 group relative",
        sub ? "pl-12 py-2.5 text-[11px]" : "text-sm",
        activePage === id 
          ? "bg-primary/15 text-primary border border-primary/25 shadow-sm" 
          : destructive 
            ? "text-destructive hover:bg-destructive/10 hover:text-destructive" 
            : "text-foreground/70 hover:text-foreground hover:bg-foreground/[0.05]"
      )}
    >
      <Icon size={sub ? 14 : 18} className={cn(
        activePage === id ? "text-primary" : "text-foreground/40 group-hover:text-primary",
        destructive && "text-destructive"
      )} />
      <span className={cn("font-black tracking-tight text-3d uppercase", destructive && "text-destructive")}>{label}</span>
      {activePage === id && (
        <div className="absolute right-4 w-1.5 h-1.5 bg-primary rounded-full shadow-sm" />
      )}
    </Link>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full gap-8">
      <div className="flex flex-col gap-1 px-2">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-primary rounded-2xl flex items-center justify-center shadow-lg transform -rotate-3 transition-transform hover:rotate-0">
            <span className="text-primary-foreground font-black text-2xl italic">A</span>
          </div>
          <div className="flex flex-col">
            <h1 className="text-2xl font-black italic tracking-tighter text-foreground leading-none text-3d">Anytime</h1>
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-primary leading-none mt-1">Soluções</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto pr-2 custom-scrollbar">
        <NavItem id="home" icon={LayoutDashboard} label="Início" />
        <NavItem id="meus_dados" icon={UserCog} label="Meus Dados" />
        <NavItem id="clientes" icon={Users} label="Clientes" />

        <div className="space-y-1">
          <button 
            onClick={() => toggleMenu('manutencao')}
            className="w-full flex items-center justify-between px-4 py-3 text-foreground/70 hover:text-foreground hover:bg-foreground/[0.05] rounded-2xl transition-all"
          >
            <div className="flex items-center gap-3">
              <Settings size={18} className="text-foreground/40" />
              <span className="text-sm font-black text-3d uppercase">Manutenção</span>
            </div>
            <ChevronDown size={14} className={cn("transition-transform duration-300", openMenus.includes('manutencao') && "rotate-180")} />
          </button>
          <div className={cn("overflow-hidden transition-all duration-300 space-y-1", openMenus.includes('manutencao') ? "max-h-[500px] opacity-100 mt-1" : "max-h-0 opacity-0")}>
            <NavItem id="manutencao_telefone" icon={Smartphone} label="Telefone" sub />
            <NavItem id="manutencao_funcionario" icon={Users} label="Funcionário" sub />
            <NavItem id="manutencao_servico" icon={Wrench} label="Serviço" sub />
            <NavItem id="manutencao_veiculo" icon={Car} label="Veículos" sub />
            <NavItem id="manutencao_combustivel" icon={Fuel} label="Combustível" sub />
            <NavItem id="maquina-bancada" icon={Cpu} label="Máquinas Bancada" sub />
            <NavItem id="perfil" icon={ShieldCheck} label="Perfis" sub />
            <NavItem id="problema" icon={AlertCircle} label="Problemas" sub />
          </div>
        </div>

        <div className="space-y-1">
          <button 
            onClick={() => toggleMenu('os')}
            className="w-full flex items-center justify-between px-4 py-3 text-foreground/70 hover:text-foreground hover:bg-foreground/[0.05] rounded-2xl transition-all"
          >
            <div className="flex items-center gap-3">
              <ClipboardList size={18} className="text-foreground/40" />
              <span className="text-sm font-black text-3d uppercase">Controle O.S.</span>
            </div>
            <ChevronDown size={14} className={cn("transition-transform duration-300", openMenus.includes('os') && "rotate-180")} />
          </button>
          <div className={cn("overflow-hidden transition-all duration-300 space-y-1", openMenus.includes('os') ? "max-h-96 opacity-100 mt-1" : "max-h-0 opacity-0")}>
            <NavItem id="os" icon={FileText} label="O.S. em Aberto" sub />
            <NavItem id="os_fechadas" icon={FileCheck} label="O.S. Fechadas" sub />
            <NavItem id="os_abertura" icon={PlusCircle} label="Nova O.S." sub />
            <NavItem id="os_excluir" icon={Trash2} label="EXCLUIR O.S." sub destructive />
          </div>
        </div>

        <NavItem id="funcionarios" icon={Users} label="Funcionários" />
        <div className="mt-4 mb-2 px-4 text-[10px] font-black text-neutral-600 uppercase tracking-widest">Relatório Geral</div>
        <NavItem id="relatorios" icon={BarChart3} label="Visão Completa" />
        <NavItem id="relatorios-desempenho" icon={TrendingUp} label="Desempenho" />
        <NavItem id="relatorios-problemas" icon={AlertCircle} label="Problemas" />
        <NavItem id="relatorios-km" icon={MapPin} label="KMs & Reembolso" />
        
        <NavItem id="migration" icon={Database} label="Migração SQL" />
      </nav>

      <div className="pt-6 border-t border-border">
        <button 
          onClick={() => auth.signOut()}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-destructive hover:bg-destructive/10 transition-all group"
        >
          <LogOut size={18} />
          <span className="font-black uppercase tracking-widest text-[11px]">Sair do Sistema</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Sidebar (Sheet) */}
      <div className="md:hidden fixed top-6 left-6 z-50">
        <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
          <SheetTrigger asChild>
            <button className="p-3 bg-primary text-primary-foreground rounded-2xl shadow-lg border border-primary-foreground/20">
              <Menu size={24} />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 glass-panel border-r border-border p-6 !rounded-none">
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-72 h-[calc(100vh-32px)] m-4 glass-panel p-6 flex-col gap-8 sticky top-4 z-40 border border-border shadow-lg">
        <SidebarContent />
      </aside>
    </>
  );
}

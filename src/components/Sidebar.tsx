"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut,
  X,
} from "lucide-react";
import { getCurrentUserPermissions } from "@/app/actions/permissions.actions";
import { AnytimeLogo } from "./AnytimeLogo";

interface SubItem {
  label: string;
  href: string;
  destructive?: boolean;
  adminOnly?: boolean;
  permissionModule?: string;
  divider?: boolean;
}

interface MenuItem {
  label: string;
  href?: string;
  subItems?: SubItem[];
}

const menuItems: MenuItem[] = [
  { label: "MENU INICIAL", href: "/dashboard" },
  {
    label: "MEUS DADOS",
    subItems: [
      { label: "Dados Pessoais", href: "/meus-dados", permissionModule: "Dados Pessoais" },
      { label: "Alterar Senha", href: "/alterar-senha", permissionModule: "Alterar Senha" },
    ],
  },
  {
    label: "CLIENTES",
    subItems: [
      { label: "Pessoa Juridica", href: "/clientes", permissionModule: "Pessoa Juridica" },
      { label: "Pessoa Fisica", href: "/cadastros/pessoa", permissionModule: "Pessoa Fisica" },
    ],
  },
  {
    label: "MANUTENCAO",
    subItems: [
      { label: "Tipo de Telefone", href: "/cadastros/tipo-telefone", permissionModule: "Tipo de Telefone" },
      { label: "Tipo de Funcionario", href: "/cadastros/tipo-funcionario", permissionModule: "Tipo de Funcionario" },
      { label: "Tipo de Servico", href: "/cadastros/tipo-servico", permissionModule: "Tipo de Servico" },
      { label: "Problema", href: "/cadastros/problema", permissionModule: "Problema" },
      { label: "Fornecedor", href: "/cadastros/fornecedor", permissionModule: "Fornecedor" },
      { label: "Veiculo", href: "/cadastros/veiculo", permissionModule: "Veiculo" },
      { label: "Gasolina", href: "/cadastros/gasolina", permissionModule: "Gasolina" },
    ],
  },
  {
    label: "ROTAS",
    subItems: [
      { label: "Gerenciar Rotas", href: "/cadastros/rota", permissionModule: "Gerenciar Rotas" },
    ],
  },
  {
    label: "CONTROLE DE O.S.",
    subItems: [
      { label: "O.S. Preenchidas", href: "/chamados/preenchidas", permissionModule: "O.S. Preenchidas" },
      { label: "Nova O.S.", href: "/chamados/abrir", permissionModule: "Nova O.S." },
      { label: "O.S. Excluidas", href: "/chamados/excluidas", permissionModule: "O.S. Excluidas" },
      { label: "Máquina de Bancada", href: "/maquina-bancada", permissionModule: "Maquina de Bancada" },
    ],
  },
  {
    label: "COMERCIAL",
    subItems: [
      { label: "Propostas Rápidas", href: "/propostas", permissionModule: "Propostas Rapidas" },
    ],
  },
  {
    label: "TERMOS",
    href: "/termos",
  },
  {
    label: "FUNCIONARIOS",
    subItems: [
      { label: "Lista de Funcionario", href: "/cadastros/funcionario", permissionModule: "Lista de Funcionario" },
      { label: "Novo Cadastro", href: "/cadastros/funcionario/novo", permissionModule: "Novo Cadastro" },
    ],
  },
  {
    label: "RELATORIOS",
    subItems: [
      { label: "Visao Geral", href: "/relatorios/geral?mode=completo", permissionModule: "Relatorios" },
      { label: "Por Cliente", href: "#", divider: true, permissionModule: "Relatorios" },
      { label: "Dashboard & PDF", href: "/relatorios/dashboard", permissionModule: "Relatorios" },
      { label: "Visitas Mensais", href: "/relatorios/visitas-mensais", permissionModule: "Relatorios" },
      { label: "Atendimentos Detalhado", href: "/relatorios/atendimentos-detalhado", permissionModule: "Relatorios" },
    ],
  },
  {
    label: "MARKETING",
    subItems: [
      { label: "Mala Direta (E-Mail)", href: "/marketing", permissionModule: "Marketing" },
    ],
  },
];

function createRipple(e: React.MouseEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.6;
  const x = e.clientX - rect.left - size / 2;
  const y = e.clientY - rect.top - size / 2;
  const ripple = document.createElement("span");
  ripple.className = "sidebar-ripple";
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
  el.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
}

const PERM_CACHE_KEY = "anytime_perms_v1";
async function getCachedPermissions() {
  try {
    const raw = sessionStorage.getItem(PERM_CACHE_KEY);
    if (raw) {
      const { data, ts } = JSON.parse(raw);
      if (Date.now() - ts < 5 * 60 * 1000) return data;
    }
  } catch { /* ignore */ }
  const res = await getCurrentUserPermissions();
  try {
    sessionStorage.setItem(PERM_CACHE_KEY, JSON.stringify({ data: res, ts: Date.now() }));
  } catch { /* ignore */ }
  return res;
}

export function Sidebar() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [flyoutTop, setFlyoutTop] = useState(0);
  const [allowedModules, setAllowedModules] = useState<string[] | "ALL">([]);
  const [loadingPerms, setLoadingPerms] = useState(true);
  const [userInfo, setUserInfo] = useState<{ nome: string; role: string; login?: string } | null>(null);
  const [isGifVisible, setIsGifVisible] = useState(true);
  const [loadingHref, setLoadingHref] = useState<string | null>(null);

  const sidebarRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const pathname = usePathname();
  const router = useRouter();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    getCachedPermissions().then((res) => {
      if (res.success && "isAdmin" in res) {
        setAllowedModules(res.isAdmin ? "ALL" : res.modulos || []);
      }
      setLoadingPerms(false);
    });
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.nome) setUserInfo({ nome: d.nome, login: d.login, role: d.role || "Usuario" });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoadingHref(null);
    setIsGifVisible(true);
  }, [pathname]);

  const visibleMenuItems = useMemo(() => {
    return menuItems.filter((item: MenuItem) => {
      if (allowedModules === "ALL") return true;
      const isParentAllowed = allowedModules.includes(item.label);
      const isAnyChildAllowed = item.subItems?.some(
        (sub) => sub.permissionModule && allowedModules.includes(sub.permissionModule)
      );
      return isParentAllowed || isAnyChildAllowed;
    });
  }, [allowedModules]);

  const handleMouseEnter = useCallback((label: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const el = itemRefs.current[label];
    if (el && sidebarRef.current) {
      const sidebarRect = sidebarRef.current.getBoundingClientRect();
      const itemRect = el.getBoundingClientRect();
      setFlyoutTop(itemRect.top - sidebarRect.top);
    }
    setActiveMenu(label);
  }, []);

  const handleMouseLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => setActiveMenu(null), 80);
  }, []);

  const handleFlyoutEnter = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  const handleFlyoutLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => setActiveMenu(null), 80);
  }, []);

  const isMenuActive = (item: MenuItem) => {
    if (item.href && pathname === item.href) return true;
    if (item.subItems)
      return item.subItems.some((s) => {
        const hrefPath = s.href.split("?")[0];
        return pathname === hrefPath || pathname === s.href;
      });
    return false;
  };

  const handleNavClick = (e: React.MouseEvent<HTMLElement>, href: string) => {
    createRipple(e);
    if (href !== "#") setLoadingHref(href);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <aside
      ref={sidebarRef}
      className="relative w-64 min-h-screen bg-card border-r border-border flex flex-col pt-6 font-sans sticky top-0 h-screen z-50 transition-colors duration-500"
    >
      <div className="px-6 mb-8 flex items-center gap-3">
        <AnytimeLogo className="w-10 h-10" />
        <div className="flex flex-col">
          <h1 className="text-lg font-black tracking-tight text-foreground leading-none">ANYTIME</h1>
          <span className="text-primary font-bold text-[10px] tracking-[0.2em] uppercase mt-1">SOLUCOES TI</span>
        </div>
      </div>

      <div className="px-5 mb-4">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-primary/5 border border-primary/10">
          <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
            <span className="text-primary text-xs font-bold">
              {userInfo?.nome
                ? userInfo.nome.split(" ").map((n: string) => n[0]).slice(0, 2).join("").toUpperCase()
                : "?"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{userInfo?.nome || "Carregando..."}</p>
            <p className="text-[10px] text-muted-foreground">{userInfo?.role || ""}</p>
          </div>
        </div>
      </div>

      <nav
        className="flex-1 px-3 overflow-y-auto pb-6"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#333 transparent" }}
      >
        <div className="space-y-1">
          {loadingPerms && (
            <div className="px-4 py-3 text-xs text-muted-foreground animate-pulse">Carregando permissoes...</div>
          )}
          {!loadingPerms && visibleMenuItems.map((item: MenuItem) => {
            const hasSubItems = !!item.subItems;
            const isActive = isMenuActive(item);
            const isHovered = activeMenu === item.label;
            const isLinkLoading = !hasSubItems && loadingHref === item.href;

            return (
              <div
                key={item.label}
                ref={(el) => { itemRefs.current[item.label] = el; }}
                onMouseEnter={() => (hasSubItems ? handleMouseEnter(item.label) : undefined)}
                onMouseLeave={hasSubItems ? handleMouseLeave : undefined}
                className="relative"
              >
                {hasSubItems ? (
                  <div
                    className={[
                      "sidebar-menu-item flex items-center justify-between w-full px-4 py-3 rounded-lg text-[13px] font-bold uppercase tracking-wide cursor-default select-none transition-all duration-150",
                      isHovered ? "bg-primary/10 text-primary border-l-2 border-primary"
                        : isActive ? "text-primary bg-foreground/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06]",
                    ].join(" ")}
                    onClick={(e) => { createRipple(e as any); handleMouseEnter(item.label); }}
                  >
                    <span>{item.label}</span>
                    <svg
                      className={"w-3 h-3 transition-transform duration-150 " + (isHovered ? "rotate-0 opacity-100" : "opacity-40")}
                      fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                ) : (
                  <Link
                    href={item.href || "#"}
                    onClick={(e) => handleNavClick(e, item.href || "#")}
                    className={[
                      "sidebar-menu-item flex items-center justify-between w-full px-4 py-3 rounded-lg text-[13px] font-bold uppercase tracking-wide transition-all duration-150",
                      isActive ? "text-primary bg-primary/10"
                        : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.06]",
                    ].join(" ")}
                  >
                    <span>{item.label}</span>
                    {isLinkLoading && <span className="sidebar-spinner" />}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </nav>

      {activeMenu && (() => {
        const item = visibleMenuItems.find((m: MenuItem) => m.label === activeMenu);
        if (!item?.subItems) return null;
        return (
          <div
            onMouseEnter={handleFlyoutEnter}
            onMouseLeave={handleFlyoutLeave}
            className="fixed z-[999] sidebar-flyout"
            style={{
              left: sidebarRef.current ? sidebarRef.current.getBoundingClientRect().right : 256,
              top: (sidebarRef.current ? sidebarRef.current.getBoundingClientRect().top : 0) + flyoutTop,
            }}
          >
            <div className="absolute -left-2 top-0 w-2 h-full" />
            <div className="bg-card border border-border rounded-xl shadow-2xl shadow-black/30 dark:shadow-black/50 py-2 min-w-[200px] overflow-hidden backdrop-blur-xl">
              <div className="px-4 py-2 border-b border-border">
                <p className="text-[10px] font-bold text-primary uppercase tracking-[0.15em]">{activeMenu}</p>
              </div>
              <div className="py-1">
                {item.subItems.map((sub: SubItem) => {
                  if (sub.permissionModule && allowedModules !== "ALL" && !allowedModules.includes(sub.permissionModule))
                    return null;
                  if (sub.divider) {
                    return (
                      <div key={sub.label} className="px-4 pt-3 pb-1">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-px bg-border/60" />
                          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground/60">{sub.label}</span>
                          <div className="flex-1 h-px bg-border/60" />
                        </div>
                      </div>
                    );
                  }
                  const isSubActive = pathname === sub.href || pathname === sub.href.split("?")[0];
                  const isSubLoading = loadingHref === sub.href;
                  return (
                    <Link
                      key={sub.label}
                      href={sub.href}
                      onClick={(e) => { handleNavClick(e, sub.href); setActiveMenu(null); }}
                      className={[
                        "sidebar-flyout-item flex items-center gap-2 px-4 py-2.5 text-[13px] transition-all duration-100",
                        sub.destructive ? "text-red-500 hover:bg-red-500/10 hover:text-red-400 font-bold"
                          : isSubActive ? "text-primary bg-primary/10 font-semibold"
                          : "text-foreground/70 hover:text-foreground hover:bg-foreground/[0.07] font-medium",
                      ].join(" ")}
                    >
                      <span className={"w-0.5 h-4 rounded-full flex-shrink-0 " + (sub.destructive ? "bg-red-500/40" : isSubActive ? "bg-primary" : "bg-border")} />
                      <span className="flex-1">{sub.label}</span>
                      {isSubLoading && <span className="sidebar-spinner" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {userInfo?.login === "marcus.ferreira" && isGifVisible && (
        <div className="px-3 mb-2 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="relative group p-1.5 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/5 to-transparent border border-primary/20 shadow-xl overflow-hidden glass-panel">
            <button
              onClick={() => setIsGifVisible(false)}
              className="absolute top-2 right-2 z-10 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
            >
              <X size={12} />
            </button>
            <div className="aspect-square relative rounded-xl overflow-hidden">
              <img
                src="/anytime_marcus.gif"
                alt="Special Content"
                className="w-full h-full object-cover rounded-xl"
                onError={(e) => { e.currentTarget.src = "/anytime_marcus.png"; }}
              />
            </div>
            <p className="mt-2 text-[9px] font-black text-center text-primary uppercase tracking-[0.2em] animate-pulse">
              Novidades!
            </p>
          </div>
        </div>
      )}

      <div className="p-3 border-t border-border">
        <form action="/api/auth/signout" method="POST">
          <button
            className="sidebar-menu-item w-full flex items-center gap-3 px-4 py-3 text-[13px] font-bold uppercase tracking-wide rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all"
            onClick={(e) => createRipple(e as any)}
          >
            <LogOut className="w-4 h-4" />
            SAIR
          </button>
        </form>
      </div>
    </aside>
  );
}

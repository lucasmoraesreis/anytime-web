"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * NavigationLoadingIndicator
 *
 * - Barra de progresso fina no topo da tela ao navegar entre páginas
 * - Ativa cursor "progress" no <body> enquanto a navegação acontece
 * - Detector de cliques em <a> e <button[type=submit]> para acionar o estado
 */
export function NavigationLoadingIndicator() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevPathRef = useRef(pathname);

  // Intercept link clicks
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!target) return;

      const href = target.getAttribute("href") || "";
      // Ignore external, hash-only, or same-page links
      if (
        href.startsWith("http") ||
        href.startsWith("mailto") ||
        href === "#" ||
        href.startsWith("#")
      )
        return;

      // Ignore if already on this page (same pathname, ignoring query)
      const targetPath = href.split("?")[0];
      if (targetPath === pathname) return;

      startLoading();
    };

    document.addEventListener("click", handleClick, { capture: true });
    return () => document.removeEventListener("click", handleClick, { capture: true });
  }, [pathname]);

  // Finish loading when path changes
  useEffect(() => {
    if (pathname !== prevPathRef.current) {
      prevPathRef.current = pathname;
      finishLoading();
    }
  }, [pathname]);

  const startLoading = () => {
    setLoading(true);
    setProgress(10);
    document.body.classList.add("nav-loading-cursor");

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 85) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 85;
        }
        return p + Math.random() * 8 + 2;
      });
    }, 180);
  };

  const finishLoading = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setProgress(100);
    document.body.classList.remove("nav-loading-cursor");
    setTimeout(() => {
      setLoading(false);
      setProgress(0);
    }, 350);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      document.body.classList.remove("nav-loading-cursor");
    };
  }, []);

  if (!loading && progress === 0) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] h-[3px] pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="h-full bg-primary shadow-[0_0_8px_2px_hsl(var(--primary)/0.5)] transition-all"
        style={{
          width: `${progress}%`,
          transition: progress === 100
            ? "width 0.15s ease-out, opacity 0.3s ease 0.15s"
            : "width 0.18s ease",
          opacity: progress === 100 ? 0 : 1,
        }}
      />
    </div>
  );
}

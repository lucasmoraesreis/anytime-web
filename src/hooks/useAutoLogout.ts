'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { signOut } from '@/app/actions/auth';
import { toast } from '@/hooks/use-toast';

const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutos

export function useAutoLogout() {
  const router = useRouter();
  const timerRef = useRef<NodeJS.Timeout>(null);

  useEffect(() => {
    // Check if we are on the login page; if so, do nothing.
    if (typeof window !== 'undefined' && window.location.pathname === '/login') return;

    const logout = async () => {
      try {
        toast({
          title: 'Sessão Expirada',
          description: 'Você foi desconectado por inatividade.',
          variant: 'destructive',
        });
        await signOut();
        router.replace('/login');
      } catch (err) {
        console.error("Auto-logout error:", err);
      }
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(logout, TIMEOUT_MS);
    };

    // Events to track user activity
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
    
    events.forEach((event) => {
      window.addEventListener(event, resetTimer, { passive: true });
    });

    // Start timer initially
    resetTimer();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [router]);
}

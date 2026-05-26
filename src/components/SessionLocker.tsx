'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { signOut } from '@/app/actions/auth';
import { Loader2 } from 'lucide-react';
import { useAutoLogout } from '@/hooks/useAutoLogout';

export function SessionLocker() {
  const router = useRouter();
  const pathname = usePathname();
  const [locking, setLocking] = useState(false);

  useAutoLogout();

  useEffect(() => {
    // If the flag doesn't exist, it means the tab was opened via a pasted link
    // or opened in a new tab manually without being transferred correctly
    const isLocked = sessionStorage.getItem('anytime_session_authenticated') !== 'true';

    if (isLocked) {
      setLocking(true);
      // Destroy server session immediately to burn the bridge
      signOut().then(() => {
        // Force them back to login
        router.replace('/login');
      });
    }
  }, [pathname, router]);

  if (locking) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#09090b] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-12 h-12 animate-spin text-emerald-500" />
        <p className="text-white text-xs font-bold uppercase tracking-widest">
          Acesso Direto Bloqueado. Redirecionando...
        </p>
      </div>
    );
  }

  return null;
}

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from '@/lib/session';

const publicRoutes = ['/login'];

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isPublicRoute = publicRoutes.includes(path);
  const isProtectedRoute = !isPublicRoute;

  const sessionCookie = req.cookies.get('session')?.value;
  const session = sessionCookie ? await decrypt(sessionCookie) : null;

  // Se for protegida e NÃO tiver sessão, bloqueia pro Login
  if (isProtectedRoute && !session) {
    return NextResponse.redirect(new URL('/login', req.nextUrl));
  }

  // Se tiver sessão e estiver na raiz ou login, joga pro painel operacional de chamados
  if (session && (path === '/' || isPublicRoute)) {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
  }

  return NextResponse.next();
}

// Configura o matcher para não rodar em arquivos estáticos, assets, etc
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|images|uploads|favicon.ico).*)'],
};

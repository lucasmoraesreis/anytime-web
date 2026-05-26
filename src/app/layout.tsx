import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { ThemeProvider } from '@/components/theme-provider';
import { ThemeColorManager } from '@/components/ThemeColorManager';
import { getSession } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Anytime Dashboard',
  description: 'Anytime Soluções em Tecnologia - Modern Enterprise Hub',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  const serverTheme = session?.userParams?.tema || undefined;
  const serverColor = session?.userParams?.cor || undefined;

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased min-h-screen">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ThemeColorManager serverTheme={serverTheme} serverColor={serverColor} />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

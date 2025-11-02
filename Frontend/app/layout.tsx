import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import Providers from '@/components/providers/Providers';

import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'VeriCV — Historial Verificado en Blockchain',
  description:
    'Conecta tu wallet, firma validaciones laborales y comparte tu historial profesional verificado en la blockchain.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="bg-slate-100">
      <body className={`${inter.variable} min-h-screen bg-slate-100 text-slate-900 antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}


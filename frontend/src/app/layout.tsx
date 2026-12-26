import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/auth/AuthProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'TaskFlow',
  description: 'TaskFlow project and task management',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f4f6fb] font-sans text-slate-900 antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}

import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Eng.Ahmed Abmaqsoud | Educational Platform',
  description: 'Official course management and academic resource portal by Eng. Ahmed Abmaqsoud.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-nexora-dark text-white min-h-screen selection:bg-orange-500/30 selection:text-orange-200 antialiased">
        {children}
      </body>
    </html>
  );
}

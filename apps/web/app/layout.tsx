import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Living Chess',
  description: 'Chess where every piece is a living warrior.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

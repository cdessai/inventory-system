import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chaitanya’s Super Mart',
  description: 'Inventory, purchasing, POS and reporting for Chaitanya’s Super Mart',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

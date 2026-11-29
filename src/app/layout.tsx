import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: PRODUCT_NAME,
  description: 'A design workspace: pages, designs, an infinite canvas and a chat panel.',
};

export const viewport: Viewport = {
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

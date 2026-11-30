import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { DevTools } from '@/features/dev/DevTools';
import { PRODUCT_NAME } from '@/lib/product';

export const metadata: Metadata = {
  title: PRODUCT_NAME,
  description: 'A video editor with a timeline, a player and an agent that edits with you.',
};

export const viewport: Viewport = {
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>
        {children}
        <DevTools />
      </body>
    </html>
  );
}

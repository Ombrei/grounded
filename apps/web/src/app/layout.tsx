import type { Metadata, Viewport } from 'next';
import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import { AppShell } from '@/components/AppShell';
import { GroundedProvider } from '@/lib/store';
import './globals.css';

export const metadata: Metadata = {
  title: 'Grounded — ADHD Habit Tracker',
  description: 'Calm, impossible-to-forget ADHD habit tracker for iPhone PWA and Windows HUD.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Grounded',
  },
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#14181c',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="calm-glass">
      <body>
        <GroundedProvider>
          <AppShell>{children}</AppShell>
        </GroundedProvider>
      </body>
    </html>
  );
}

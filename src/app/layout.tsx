import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { AppProvider } from '@/lib/store';
import { ToastProvider } from '@/lib/toast';
import { ThemeProvider } from '@/lib/theme';
import { CyberShieldChatbot } from '@/components/chat/CyberShieldChatbot';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'CyberShield — AI-Based Cyber Threat Detection & Protection',
  description: 'Inspect suspicious links, messages, emails, QR codes and files. Understand potential threats before you interact with them.',
  keywords: ['cybersecurity', 'phishing detection', 'URL scanner', 'QR code scanner', 'malware analysis', 'threat intelligence'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className="dark" suppressHydrationWarning>
      <body className="bg-background text-text-primary antialiased font-sans">
        <ThemeProvider>
          <AuthProvider>
            <AppProvider>
              <ToastProvider>
                {children}
                <CyberShieldChatbot />
              </ToastProvider>
            </AppProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

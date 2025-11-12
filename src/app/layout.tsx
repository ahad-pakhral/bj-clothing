import type { Metadata } from 'next';
import './globals.css';
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics';
import { Suspense } from 'react';
import Loading from './loading'; // Import the loading component
import { ClientProviders } from './ClientProviders';
import { getSiteSettings } from '@/services/homepageConfigService';
import { availableThemes } from '@/styles/themes';

// Use system fonts to avoid network dependencies
// const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
// const playfairDisplay = Playfair_Display({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-playfair-display' });

export const metadata: Metadata = {
  title: 'BJ CLOTHING - Premium Fashion & Apparel',
  description: 'Discover stylish clothing and premium fashion. Your trusted destination for quality apparel and contemporary fashion.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const activeThemeName = settings.activeTheme || 'regalMinimalism';
  const activeTheme = availableThemes.find(t => t.name === activeThemeName) || availableThemes[0];
  
  const themeStyle = {
    '--background': activeTheme.colors.background,
    '--foreground': activeTheme.colors.foreground,
    '--card': activeTheme.colors.card,
    '--card-foreground': activeTheme.colors.cardForeground,
    '--popover': activeTheme.colors.popover,
    '--popover-foreground': activeTheme.colors.popoverForeground,
    '--primary': activeTheme.colors.primary,
    '--primary-foreground': activeTheme.colors.primaryForeground,
    '--secondary': activeTheme.colors.secondary,
    '--secondary-foreground': activeTheme.colors.secondaryForeground,
    '--muted': activeTheme.colors.muted,
    '--muted-foreground': activeTheme.colors.mutedForeground,
    '--accent': activeTheme.colors.accent,
    '--accent-foreground': activeTheme.colors.accentForeground,
    '--destructive': activeTheme.colors.destructive,
    '--destructive-foreground': activeTheme.colors.destructiveForeground,
    '--border': activeTheme.colors.border,
    '--input': activeTheme.colors.input,
    '--ring': activeTheme.colors.ring,
  } as React.CSSProperties;

  return (
    <html lang="en" className="disable-scroll-lock-compensation" style={themeStyle} suppressHydrationWarning>
      <head>
        {/* Favicon links and other head elements can be added here */}
      </head>
      <body className="font-body antialiased" suppressHydrationWarning>
        <Suspense>
          <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        </Suspense>
        <ClientProviders>
          <Suspense fallback={<Loading />}>
            {children}
          </Suspense>
        </ClientProviders>
      </body>
    </html>
  );
}
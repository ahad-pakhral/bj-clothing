'use client';

import { PageWrapper } from "@/components/layout/PageWrapper";
import { GlassCard } from "@/components/ui/glass-card";
import { GlassButton } from "@/components/ui/glass-button";
import { GlassInput } from "@/components/ui/glass-input";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function GlassThemeDocs() {
  return (
    <PageWrapper>
      <div className="container py-4 md:py-8">
        <div className="text-center mb-12">
          <h1 className="font-headline text-4xl font-bold text-primary mb-4">Apple Liquid Glass Theme</h1>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            A modern design language inspired by Apple's glassmorphism aesthetic, featuring transparency, blur effects, and subtle shadows.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          <GlassCard className="text-center p-6">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <div className="w-8 h-8 rounded-full bg-primary/30 backdrop-blur-sm"></div>
            </div>
            <h3 className="font-headline text-xl font-bold mb-2">Transparency</h3>
            <p className="text-muted-foreground">
              Elements feature subtle transparency that allows backgrounds to show through
            </p>
          </GlassCard>

          <GlassCard className="text-center p-6">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary/20 backdrop-blur-md"></div>
            </div>
            <h3 className="font-headline text-xl font-bold mb-2">Blur Effects</h3>
            <p className="text-muted-foreground">
              Background blur creates depth and visual interest while maintaining readability
            </p>
          </GlassCard>

          <GlassCard className="text-center p-6">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary/10 shadow-glass"></div>
            </div>
            <h3 className="font-headline text-xl font-bold mb-2">Subtle Shadows</h3>
            <p className="text-muted-foreground">
              Soft shadows provide depth without overwhelming the interface
            </p>
          </GlassCard>
        </div>

        <GlassCard className="mb-12">
          <h2 className="font-headline text-2xl font-bold mb-6 text-primary">Implementation Guide</h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="font-headline text-xl font-semibold mb-3">1. Theme Provider</h3>
              <p className="text-muted-foreground mb-3">
                Wrap your application with the ThemeProvider component:
              </p>
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                {`import { ThemeProvider } from '@/components/theme/ThemeProvider';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}`}
              </pre>
            </div>

            <div>
              <h3 className="font-headline text-xl font-semibold mb-3">2. Theme Switcher</h3>
              <p className="text-muted-foreground mb-3">
                Add the theme switcher to allow users to toggle between themes:
              </p>
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                {`import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';

export function Header() {
  return (
    <header>
      <ThemeSwitcher />
    </header>
  );
}`}
              </pre>
            </div>

            <div>
              <h3 className="font-headline text-xl font-semibold mb-3">3. Glass Components</h3>
              <p className="text-muted-foreground mb-3">
                Use glass components for a consistent look:
              </p>
              <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                {`import { GlassCard, GlassButton, GlassInput } from '@/components/ui';

export default function GlassDemo() {
  return (
    <GlassCard>
      <h2>Glass Card</h2>
      <GlassInput placeholder="Glass input" />
      <GlassButton>Click me</GlassButton>
    </GlassCard>
  );
}`}
              </pre>
            </div>
          </div>
        </GlassCard>

        <div className="text-center">
          <Link href="/glass-demo">
            <Button size="lg" className="mr-4">
              Try Glass Demo
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="lg">
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </PageWrapper>
  );
}
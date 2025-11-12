'use client';

import { CartWishlistProvider } from '@/context/CartWishlistContext';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { Toaster } from '@/components/ui/toaster';
import { LoadNotification } from '@/components/effects/LoadNotification';
import { useEffect, useState, useRef } from 'react';
import { getCacheSettings } from '@/services/homepageConfigService';

// Component to fix hydration issues caused by browser extensions
function HydrationFixer() {
  useEffect(() => {
    // Remove attributes added by browser extensions that cause hydration mismatches
    const body = document.body;
    if (body.hasAttribute('cz-shortcut-listen')) {
      body.removeAttribute('cz-shortcut-listen');
    }
    
    // Remove attributes from html tag added by browser extensions
    const html = document.documentElement;
    if (html.hasAttribute('speedupyoutubeads')) {
      html.removeAttribute('speedupyoutubeads');
    }
    // Add any other extension attributes you've seen here
  }, []);
  
  return null;
}

function AutoReloader() {
  const [devMode, setDevMode] = useState(false);
  const lastUpdatedRef = useRef<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const checkAndUpdate = async () => {
      try {
        const settings = await getCacheSettings();
        setDevMode(settings.disableCache);

        if (settings.disableCache && settings.cacheBuster) {
          if (lastUpdatedRef.current && lastUpdatedRef.current !== settings.cacheBuster) {
            console.log('New update detected. Reloading page...');
            window.location.reload();
          }
          lastUpdatedRef.current = settings.cacheBuster;
        }
      } catch (e) {
        console.error("Failed to check for updates:", e);
      }
    };
    
    // Initial check
    checkAndUpdate();
    
    // Set up interval check
    intervalRef.current = setInterval(checkAndUpdate, 5000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []); // Empty dependency array to run only once

  return devMode ? <LoadNotification /> : null;
}


export function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartWishlistProvider>
          <HydrationFixer />
          {children}
          <Toaster />
          {/* <AutoReloader /> */}
        </CartWishlistProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import type { FooterConfig } from '@/types';
import { getSiteSettings } from '@/services/homepageConfigService';
import { Skeleton } from '../ui/skeleton';

export function Footer() {
  const [footerConfig, setFooterConfig] = useState<FooterConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const settings = await getSiteSettings();
        setFooterConfig(settings.footerConfig || { columns: [] });
      } catch (error) {
        console.error("Error fetching footer data:", error);
        setFooterConfig({ columns: [] });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const renderLinkSkeleton = (count: number) => (
    <div className="space-y-2">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="h-5 w-3/4 bg-muted rounded"></div>
      ))}
    </div>
  );

  return (
    <footer className="bg-card border-t border-border">
      <div className="container py-6 md:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 mb-8">
          <div className="col-span-2 lg:col-span-2">
            <h3 className="font-headline text-xl font-semibold mb-4 text-primary">BJ CLOTHING</h3>
            <p className="text-sm text-muted-foreground max-w-sm">
              Stylish clothing and premium fashion, designed for the modern lifestyle.
            </p>
          </div>

          {loading ? (
             <>
              {[...Array(3)].map((_, i) => (
                <div key={`col-skel-${i}`} className="col-span-1">
                  <div className="h-6 w-1/2 bg-muted rounded mb-4"></div>
                  {renderLinkSkeleton(3)}
                </div>
              ))}
             </>
          ) : (
            footerConfig?.columns.map((column, index) => (
              <div key={index} className="col-span-1">
                <h4 className="font-semibold mb-4 text-sm uppercase tracking-wider">{column.title}</h4>
                {column.links.length > 0 ? (
                  <ul className="space-y-2 text-sm">
                    {column.links.map((link, linkIndex) => (
                      <li key={linkIndex}>
                        <Link href={link.href} className="text-muted-foreground hover:text-primary transition-colors truncate block max-w-[150px]">
                          {link.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))
          )}
        </div>
        <div className="border-t border-border pt-8 text-center text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} BJ CLOTHING. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

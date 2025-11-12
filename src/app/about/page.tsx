
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Skeleton } from "@/components/ui/skeleton";
import type { PageContent } from '@/types';
import { getPageContent } from '@/services/homepageConfigService';
import { useToast } from '@/hooks/use-toast';

export default function AboutPage() {
  const [content, setContent] = useState<PageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchContent = async () => {
      setLoading(true);
      try {
        const pageContent = await getPageContent();
        setContent(pageContent);
      } catch (error) {
        console.error("Error fetching about page content:", error);
        toast({ title: "Error", description: "Could not load page content.", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchContent();
  }, [toast]);

  if (loading) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 lg:py-16">
          <header className="mb-12 text-center max-w-3xl mx-auto">
            <Skeleton className="h-12 w-2/3 mx-auto mb-4" />
            <Skeleton className="h-6 w-1/2 mx-auto" />
          </header>
          <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
            <Skeleton className="h-96 w-full rounded-lg" />
            <div className="space-y-4">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="container py-6 md:py-12 lg:py-16">
        <header className="mb-12 text-center max-w-3xl mx-auto">
          <h1 className="font-headline text-4xl md:text-5xl font-bold text-primary">
            {content?.about_title || 'About BJ CLOTHING'}
          </h1>
          <p className="text-lg text-muted-foreground mt-2">
            {content?.about_subtitle || 'Where Style Meets Quality'}
          </p>
        </header>

        <div className="grid md:grid-cols-2 gap-12 md:gap-16 items-center">
          <div>
            <Image
              src={content?.about_image_url || "https://placehold.co/1200x800.png"}
              alt="Fashion design and clothing"
              width={1200}
              height={800}
              className="rounded-lg shadow-2xl object-cover w-full h-auto"
              data-ai-hint="fashion design"
            />
          </div>
          <div className="prose prose-lg max-w-none text-muted-foreground leading-relaxed whitespace-pre-line">
            {content?.about_body || "Content for the about page can be edited in the admin panel."}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

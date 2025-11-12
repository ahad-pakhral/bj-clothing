
'use client';

import { useEffect, useState } from 'react';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { SimpleAccordion, SimpleAccordionContent, SimpleAccordionItem, SimpleAccordionTrigger } from "@/components/ui/simple-accordion";
import { Skeleton } from "@/components/ui/skeleton";
import type { FAQ, PageContent } from '@/types';
import { getFaqs } from '@/services/faqService';
import { getPageContent } from '@/services/homepageConfigService';
import { useToast } from '@/hooks/use-toast';
import { HelpCircle } from 'lucide-react';

export default function FAQsPage() {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [pageContent, setPageContent] = useState<PageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchFAQs = async () => {
      setLoading(true);
      try {
        const [fetchedFaqs, content] = await Promise.all([
            getFaqs(),
            getPageContent()
        ]);
        setFaqs(fetchedFaqs);
        setPageContent(content);
      } catch (error) {
        console.error("Error fetching FAQs:", error);
        toast({ title: "Error", description: "Could not load FAQs.", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    fetchFAQs();
  }, [toast]);

  return (
    <PageWrapper>
      <div className="container py-6 md:py-12 lg:py-16">
        <header className="mb-12 text-center">
          <h1 className="font-headline text-4xl md:text-5xl font-bold text-primary">{pageContent?.faqs_title || 'Frequently Asked Questions'}</h1>
          <p className="text-lg text-muted-foreground mt-2">{pageContent?.faqs_subtitle || 'Find answers to common questions about our products, services, and policies.'}</p>
        </header>

        {loading ? (
          <div className="max-w-3xl mx-auto space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-md" />
            ))}
          </div>
        ) : faqs.length > 0 ? (
          <SimpleAccordion type="single" className="w-full max-w-3xl mx-auto space-y-3">
            {faqs.map((faq, index) => (
              <SimpleAccordionItem key={faq.id || index} value={`item-${index}`} className="border border-border rounded-lg shadow-sm bg-card hover:shadow-md transition-shadow">
                <SimpleAccordionTrigger className="p-4 md:p-6 text-left hover:no-underline">
                  <span className="font-semibold text-base md:text-lg text-primary">{faq.question}</span>
                </SimpleAccordionTrigger>
                <SimpleAccordionContent className="p-4 md:p-6 pt-0 text-muted-foreground">
                  <div className="prose prose-sm max-w-none whitespace-pre-line">{faq.answer}</div>
                </SimpleAccordionContent>
              </SimpleAccordionItem>
            ))}
          </SimpleAccordion>
        ) : (
          <div className="text-center py-10">
            <HelpCircle className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <p className="text-xl text-muted-foreground">No FAQs available at the moment.</p>
            <p className="text-sm text-muted-foreground mt-2">Please check back later or contact us if you have a specific question.</p>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}

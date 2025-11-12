
'use client';

import { useEffect, useState } from 'react';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Phone, MapPin } from "lucide-react";
import type { ContactInfo, PageContent } from '@/types';
import { getContactInfo, getPageContent } from '@/services/homepageConfigService'; // Updated service
import { useToast } from '@/hooks/use-toast';

export default function ContactUsPage() {
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null);
  const [pageContent, setPageContent] = useState<PageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchInfo = async () => {
      setLoading(true);
      try {
        const [info, content] = await Promise.all([
          getContactInfo(),
          getPageContent(),
        ]);
        setContactInfo(info);
        setPageContent(content);
      } catch (error) {
        console.error("Error fetching contact info:", error);
        toast({ title: "Error", description: "Could not load contact information.", variant: "destructive" });
        setContactInfo({ email: 'Not Available', phone: 'Not Available', address: 'Not Available' });
      } finally {
        setLoading(false);
      }
    };
    fetchInfo();
  }, [toast]);

  return (
    <PageWrapper>
      <div className="container py-6 md:py-12 lg:py-16">
        <header className="mb-12 text-center">
          <h1 className="font-headline text-4xl md:text-5xl font-bold text-primary">{pageContent?.contact_title || 'Get in Touch'}</h1>
          <p className="text-lg text-muted-foreground mt-2">{pageContent?.contact_subtitle || "We'd love to hear from you. Reach out with any questions or inquiries."}</p>
        </header>

        {loading ? (
          <Card className="max-w-2xl mx-auto shadow-lg">
            <CardHeader>
              <Skeleton className="h-8 w-1/2 mx-auto mb-2" />
              <Skeleton className="h-5 w-3/4 mx-auto" />
            </CardHeader>
            <CardContent className="space-y-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-start space-x-4">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="space-y-2 flex-grow">
                    <Skeleton className="h-5 w-1/4" />
                    <Skeleton className="h-5 w-3/4" />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : contactInfo ? (
          <Card className="max-w-2xl mx-auto shadow-xl border-primary/20">
            <CardHeader>
              <CardTitle className="font-headline text-2xl text-center text-primary">Contact Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {contactInfo.email && (
                <div className="flex items-start space-x-4">
                  <Mail className="h-6 w-6 text-primary mt-1 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-lg">Email Us</h3>
                    <a href={`mailto:${contactInfo.email}`} className="text-muted-foreground hover:text-primary transition-colors">
                      {contactInfo.email}
                    </a>
                  </div>
                </div>
              )}
              {contactInfo.phone && (
                <div className="flex items-start space-x-4">
                  <Phone className="h-6 w-6 text-primary mt-1 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-lg">Call Us</h3>
                    <a href={`tel:${contactInfo.phone}`} className="text-muted-foreground hover:text-primary transition-colors">
                      {contactInfo.phone}
                    </a>
                  </div>
                </div>
              )}
              {contactInfo.address && (
                <div className="flex items-start space-x-4">
                  <MapPin className="h-6 w-6 text-primary mt-1 shrink-0" />
                  <div>
                    <h3 className="font-semibold text-lg">Visit Us / Mailing Address</h3>
                    <p className="text-muted-foreground whitespace-pre-line">{contactInfo.address}</p>
                  </div>
                </div>
              )}
              {(!contactInfo.email && !contactInfo.phone && !contactInfo.address) && (
                 <p className="text-muted-foreground text-center">Contact information is not currently available. Please check back later.</p>
              )}
            </CardContent>
          </Card>
        ) : null}
        
        {/* Optionally, add a contact form component here later */}
      </div>
    </PageWrapper>
  );
}

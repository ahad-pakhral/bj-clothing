
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SimpleSwitch } from '../ui/simple-switch';
import { useToast } from '@/hooks/use-toast';
import type { SiteSettings } from '@/types';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateSiteSettings } from '@/services/homepageConfigService';

interface SiteBannerFormProps {
  initialSettings?: Pick<SiteSettings, 'siteBannerText' | 'showSiteBanner'>;
  onSaveSuccess?: () => void; // Optional: callback after successful save
  isSubmittingParent?: boolean; // To disable if parent is submitting all settings
}

export function SiteBannerForm({ initialSettings, onSaveSuccess, isSubmittingParent }: SiteBannerFormProps) {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [siteBannerText, setSiteBannerText] = useState('');
  const [showSiteBanner, setShowSiteBanner] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialSettings) {
      setSiteBannerText(initialSettings.siteBannerText || '');
      setShowSiteBanner(initialSettings.showSiteBanner === undefined ? true : initialSettings.showSiteBanner);
    }
  }, [initialSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userRole = currentUser?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'super_admin') {
      toast({ title: "Permission Denied", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      await updateSiteSettings({ siteBannerText, showSiteBanner });
      
      toast({ title: "Site Banner Updated", description: "Banner settings saved." });
      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      toast({ title: "Error Saving Banner", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const actualIsSubmitting = isSubmitting || isSubmittingParent;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-xl text-primary">Site-wide Announcement Banner</CardTitle>
        <CardDescription>Customize the text and visibility of the announcement banner at the top of your site.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center space-x-2">
            <SimpleSwitch
              id="showSiteBanner"
              checked={showSiteBanner}
              onCheckedChange={setShowSiteBanner}
              disabled={actualIsSubmitting}
            />
            <Label htmlFor="showSiteBanner">Show Banner</Label>
          </div>
          {showSiteBanner && (
            <div>
              <Label htmlFor="siteBannerText">Banner Text</Label>
              <Input
                id="siteBannerText"
                value={siteBannerText}
                onChange={(e) => setSiteBannerText(e.target.value)}
                placeholder="e.g., Free Shipping on Orders Over PKR 5000"
                className="bg-background"
                disabled={actualIsSubmitting}
              />
            </div>
          )}
          <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={actualIsSubmitting}>
            {actualIsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Banner Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

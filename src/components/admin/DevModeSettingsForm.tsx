
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SimpleSwitch } from '../ui/simple-switch';
import { useToast } from '@/hooks/use-toast';
import type { SiteSettings } from '@/types';
import { Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateSiteSettings } from '@/services/homepageConfigService';
import { Alert, AlertTitle, AlertDescription as RadixAlertDescription } from '@/components/ui/alert';

interface DevModeSettingsFormProps {
  initialSettings?: Pick<SiteSettings, 'developerMode_disableCache'>;
  onSaveSuccess?: () => void;
  isSubmittingParent?: boolean;
}

export function DevModeSettingsForm({ initialSettings, onSaveSuccess, isSubmittingParent }: DevModeSettingsFormProps) {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [devModeEnabled, setDevModeEnabled] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialSettings) {
      setDevModeEnabled(initialSettings.developerMode_disableCache || false);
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
      await updateSiteSettings({ developerMode_disableCache: devModeEnabled });
      
      toast({ title: "Developer Mode Updated", description: "Your changes have been saved." });
      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      toast({ title: "Error Saving Setting", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const actualIsSubmitting = isSubmitting || isSubmittingParent;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-xl text-primary">Developer Mode</CardTitle>
        <CardDescription>Manage advanced settings for development and live updates.</CardDescription>
      </CardHeader>
      <CardContent>
        <Alert variant="default" className="mb-6 bg-yellow-50 border-yellow-200 text-yellow-800">
          <RefreshCw className="h-5 w-5 text-yellow-700" />
          <AlertTitle className="text-yellow-900">Live Reload & Notification</AlertTitle>
          <RadixAlertDescription className="text-yellow-800 text-sm">
            Enabling this mode will make the website automatically reload for all users when you save changes in the admin panel. A "Task Completed" notification will appear after reload to confirm the changes are live.
          </RadixAlertDescription>
        </Alert>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center space-x-3">
            <SimpleSwitch
              id="devModeEnabled"
              checked={devModeEnabled}
              onCheckedChange={setDevModeEnabled}
              disabled={actualIsSubmitting}
            />
            <Label htmlFor="devModeEnabled">Enable Developer Mode (Live Reload &amp; Notification)</Label>
          </div>
          <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={actualIsSubmitting}>
            {actualIsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Developer Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

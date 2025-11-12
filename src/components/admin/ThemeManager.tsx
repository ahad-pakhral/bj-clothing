'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Palette, Upload, FolderOpen } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateSiteSettings } from '@/services/homepageConfigService';
import { availableThemes } from '@/styles/themes';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';
import { Label } from '../ui/label';
import { ThemePreview } from './ThemePreview';

interface ThemeManagerProps {
  initialTheme?: string;
  onSaveSuccess?: () => void;
  isSubmittingParent?: boolean;
}

export function ThemeManager({ initialTheme, onSaveSuccess, isSubmittingParent }: ThemeManagerProps) {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [activeTheme, setActiveTheme] = useState(initialTheme || 'regalMinimalism');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // This effect ensures that if the initialTheme prop changes after the initial mount,
    // the component's state is updated to reflect that change.
    if (initialTheme) {
      setActiveTheme(initialTheme);
    }
  }, [initialTheme]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userRole = currentUser?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'super_admin') {
      toast({ title: "Permission Denied", variant: "destructive" });
      return;
    }
    
    setIsSubmitting(true);
    try {
      await updateSiteSettings({ activeTheme });
      
      toast({ title: "Theme Updated", description: "Your active site theme has been changed. Reloading..." });
      
      // Give toast time to show before reloading
      setTimeout(() => {
          window.location.reload();
      }, 1500);

      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      toast({ title: "Error Saving Theme", description: error.message, variant: "destructive" });
      setIsSubmitting(false);
    } 
  };

  const handleInstallTheme = () => {
    toast({ 
      title: "Install New Theme", 
      description: "To install a new theme, place the theme folder in the /src/app/themes directory and restart the server." 
    });
  };

  const handleManageThemes = () => {
    toast({ 
      title: "Manage Themes", 
      description: "Theme management is done by placing theme folders in the /src/app/themes directory." 
    });
  };

  const handleThemeSelect = (themeName: string) => {
    setActiveTheme(themeName);
  };

  const actualIsSubmitting = isSubmitting || isSubmittingParent;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-xl text-primary">Store Theme</CardTitle>
        <CardDescription>
          Select the visual theme for your entire website.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
                <Label htmlFor="theme-select">Active Theme</Label>
                 <Select
                    value={activeTheme}
                    onValueChange={setActiveTheme}
                    disabled={actualIsSubmitting}
                  >
                    <SelectTrigger id="theme-select" className="bg-background">
                      <SelectValue placeholder="Select a theme" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableThemes.map(theme => (
                        <SelectItem key={theme.name} value={theme.name}>{theme.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-2">Changes will apply after saving and a page reload.</p>
            </div>
            
            {/* Theme previews */}
            <div>
              <Label>Theme Previews</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-2">
                {availableThemes.map(theme => (
                  <ThemePreview
                    key={theme.name}
                    themeName={theme.name}
                    themeLabel={theme.label}
                    isActive={activeTheme === theme.name}
                    onSelect={handleThemeSelect}
                  />
                ))}
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                type="button" 
                variant="outline" 
                className="w-full sm:w-auto"
                onClick={handleManageThemes}
                disabled={actualIsSubmitting}
              >
                <FolderOpen className="mr-2 h-4 w-4" />
                Manage Themes
              </Button>
              <Button 
                type="button" 
                variant="outline" 
                className="w-full sm:w-auto"
                onClick={handleInstallTheme}
                disabled={actualIsSubmitting}
              >
                <Upload className="mr-2 h-4 w-4" />
                Install Theme
              </Button>
            </div>
            
          <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={actualIsSubmitting}>
            {actualIsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Theme
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
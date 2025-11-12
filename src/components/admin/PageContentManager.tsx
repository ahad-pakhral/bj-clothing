

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { PageContent, ThemeContent } from '@/types';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getSiteSettings, updateSiteSettings } from '@/services/homepageConfigService';
import { SimpleAccordion, SimpleAccordionContent, SimpleAccordionItem, SimpleAccordionTrigger } from '../ui/simple-accordion';
import { SimpleSelect, SimpleSelectContent, SimpleSelectItem, SimpleSelectTrigger, SimpleSelectValue } from '../ui/simple-select';
import { availableThemes } from '@/styles/themes';
import { MediaLibraryDialog } from './MediaGalleryManager';
import Image from 'next/image';
import { SimpleSwitch } from '../ui/simple-switch';

const useDebounce = <T,>(value: T, delay: number): T => {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
};


// Debounced Input Component
const DebouncedInput = ({ value, onChange, ...props }: Omit<React.ComponentProps<typeof Input>, 'onChange'> & { value: string, onChange: (value: string) => void }) => {
    const [internalValue, setInternalValue] = useState(value);
    const debouncedValue = useDebounce(internalValue, 150);
    const onChangeRef = useRef(onChange);
    
    // Update ref when onChange changes
    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        onChangeRef.current(debouncedValue);
    }, [debouncedValue]);
    
    useEffect(() => {
        if(value !== internalValue) {
            setInternalValue(value);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    return <Input {...props} value={internalValue} onChange={e => setInternalValue(e.target.value)} />;
};

// Debounced Textarea Component
const DebouncedTextarea = ({ value, onChange, ...props }: Omit<React.ComponentProps<typeof Textarea>, 'onChange'> & { value: string, onChange: (value: string) => void }) => {
    const [internalValue, setInternalValue] = useState(value);
    const debouncedValue = useDebounce(internalValue, 150);
    const onChangeRef = useRef(onChange);
    
    // Update ref when onChange changes
    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    useEffect(() => {
        onChangeRef.current(debouncedValue);
    }, [debouncedValue]);
    
    useEffect(() => {
        if(value !== internalValue) {
            setInternalValue(value);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    return <Textarea {...props} value={internalValue} onChange={e => setInternalValue(e.target.value)} />;
};


const ImageInput = ({
  id,
  label,
  value,
  onChange,
  onChoose,
  disabled,
}: {
  id: keyof PageContent;
  label: string;
  value: string | undefined;
  onChange: (field: keyof PageContent, value: string) => void;
  onChoose: () => void;
  disabled?: boolean;
}) => (
  <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <div className="flex items-center gap-2">
      <Input id={id} name={id} value={value || ''} onChange={(e) => onChange(id, e.target.value)} className="bg-background" placeholder="e.g. /media/image.jpg" disabled={disabled} />
      <Button type="button" variant="outline" onClick={onChoose} disabled={disabled}>Choose...</Button>
    </div>
    {value && (
      <div className="mt-2 border rounded-md p-2 w-24 h-24 relative">
        <Image src={value} alt={`${label} Preview`} fill sizes="(max-width: 768px) 25vw, 20vw" className="object-cover rounded-md" />
      </div>
    )}
  </div>
);


export function PageContentManager() {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  
  const [themeContent, setThemeContent] = useState<ThemeContent>({});
  const [selectedTheme, setSelectedTheme] = useState<string>(availableThemes[0].name);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);
  const [mediaTargetField, setMediaTargetField] = useState<keyof PageContent | null>(null);


  useEffect(() => {
    const loadContent = async () => {
      setInitialLoading(true);
      try {
        const settings = await getSiteSettings();
        setThemeContent(settings.themeContent || {});
        setSelectedTheme(settings.activeTheme || availableThemes[0].name)
      } catch (error) {
        toast({ title: "Error Loading Content", description: (error as Error).message, variant: "destructive" });
      } finally {
        setInitialLoading(false);
      }
    };
    loadContent();
  }, [toast]);

  const currentContent = themeContent[selectedTheme] || {};

  const handleFieldChange = useCallback((field: keyof PageContent, value: string | boolean) => {
    setThemeContent(prev => ({
        ...prev,
        [selectedTheme]: {
            ...(prev[selectedTheme] || {}),
            [field]: value,
        },
    }));
  }, [selectedTheme]);


  const openMediaLibrary = (field: keyof PageContent) => {
    setMediaTargetField(field);
    setIsMediaLibraryOpen(true);
  };
  
  const onMediaSelect = (path: string) => {
    if (mediaTargetField) {
      handleFieldChange(mediaTargetField, path);
    }
    setIsMediaLibraryOpen(false);
    setMediaTargetField(null);
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userRole = currentUser?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'super_admin') {
      toast({ title: "Permission Denied", variant: "destructive" });
      return;
    }
    setIsSubmitting(true);
    try {
      await updateSiteSettings({ themeContent: { ...themeContent, [selectedTheme]: currentContent } });
      toast({ title: "Page Content Updated", description: `Content for the "${availableThemes.find(t => t.name === selectedTheme)?.label}" theme has been saved.` });
    } catch (error: any) {
      toast({ title: "Error Saving Content", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
        <Card>
            <CardHeader>
                <CardTitle>Select Theme to Edit</CardTitle>
                <CardDescription>The content you edit below is specific to the theme selected here.</CardDescription>
            </CardHeader>
            <CardContent>
                 <SimpleSelect value={selectedTheme} onValueChange={setSelectedTheme}>
                    <SimpleSelectTrigger className="w-[280px]">
                        <SimpleSelectValue placeholder="Select a theme" />
                    </SimpleSelectTrigger>
                    <SimpleSelectContent>
                        {availableThemes.map(theme => (
                            <SimpleSelectItem key={theme.name} value={theme.name}>{theme.label}</SimpleSelectItem>
                        ))}
                    </SimpleSelectContent>
                </SimpleSelect>
            </CardContent>
        </Card>

      <SimpleAccordion type="multiple" defaultValue={['home', 'about', 'other']} className="w-full space-y-4">
        
        <Card>
          <SimpleAccordionItem value="home" className="border-b-0">
            <SimpleAccordionTrigger className="p-6 hover:no-underline">
              <CardHeader className="p-0 text-left">
                <CardTitle className="font-headline text-xl text-primary">Homepage Content</CardTitle>
                <CardDescription>Edit text for the main sections of your homepage.</CardDescription>
              </CardHeader>
            </SimpleAccordionTrigger>
            <SimpleAccordionContent className="px-6 pb-6 space-y-4">
              <div><Label htmlFor="home_hero_title">Hero Title</Label><DebouncedInput id="home_hero_title" name="home_hero_title" value={currentContent.home_hero_title || ''} onChange={(v) => handleFieldChange('home_hero_title', v)} className="bg-background" /></div>
              <div><Label htmlFor="home_hero_subtitle">Hero Subtitle</Label><DebouncedTextarea id="home_hero_subtitle" name="home_hero_subtitle" value={currentContent.home_hero_subtitle || ''} onChange={(v) => handleFieldChange('home_hero_subtitle', v)} className="bg-background" /></div>
              <div className="p-4 border rounded-md space-y-3">
                  <div className="flex items-center space-x-2">
                    <SimpleSwitch id="home_hero_button_enabled" checked={currentContent.home_hero_button_enabled} onCheckedChange={(v) => handleFieldChange('home_hero_button_enabled', v)} />
                    <Label htmlFor="home_hero_button_enabled">Enable Hero Button</Label>
                  </div>
                  {currentContent.home_hero_button_enabled && (<>
                    <div><Label htmlFor="home_hero_button_text">Hero Button Text</Label><DebouncedInput id="home_hero_button_text" name="home_hero_button_text" value={currentContent.home_hero_button_text || ''} onChange={(v) => handleFieldChange('home_hero_button_text', v)} className="bg-background" /></div>
                    <div><Label htmlFor="home_hero_button_url">Hero Button URL</Label><DebouncedInput id="home_hero_button_url" name="home_hero_button_url" value={currentContent.home_hero_button_url || ''} onChange={(v) => handleFieldChange('home_hero_button_url', v)} className="bg-background" placeholder="/shop"/></div>
                  </>)}
              </div>
              <hr/>
              <div><Label htmlFor="home_craftsmanship_subtitle">Craftsmanship Section Pre-Title</Label><DebouncedInput id="home_craftsmanship_subtitle" name="home_craftsmanship_subtitle" value={currentContent.home_craftsmanship_subtitle || ''} onChange={(v) => handleFieldChange('home_craftsmanship_subtitle', v)} className="bg-background" /></div>
              <div><Label htmlFor="home_craftsmanship_title">Craftsmanship Section Title</Label><DebouncedInput id="home_craftsmanship_title" name="home_craftsmanship_title" value={currentContent.home_craftsmanship_title || ''} onChange={(v) => handleFieldChange('home_craftsmanship_title', v)} className="bg-background" /></div>
              <div><Label htmlFor="home_craftsmanship_body">Craftsmanship Section Body Text</Label><DebouncedTextarea id="home_craftsmanship_body" name="home_craftsmanship_body" value={currentContent.home_craftsmanship_body || ''} onChange={(v) => handleFieldChange('home_craftsmanship_body', v)} className="bg-background" /></div>
              <div className="p-4 border rounded-md space-y-3">
                  <div className="flex items-center space-x-2">
                    <SimpleSwitch id="home_craftsmanship_button_enabled" checked={currentContent.home_craftsmanship_button_enabled} onCheckedChange={(v) => handleFieldChange('home_craftsmanship_button_enabled', v)} />
                    <Label htmlFor="home_craftsmanship_button_enabled">Enable Craftsmanship Button</Label>
                  </div>
                  {currentContent.home_craftsmanship_button_enabled && (<>
                    <div><Label htmlFor="home_craftsmanship_button_text">Craftsmanship Button Text</Label><DebouncedInput id="home_craftsmanship_button_text" name="home_craftsmanship_button_text" value={currentContent.home_craftsmanship_button_text || ''} onChange={(v) => handleFieldChange('home_craftsmanship_button_text', v)} className="bg-background" /></div>
                    <div><Label htmlFor="home_craftsmanship_button_url">Craftsmanship Button URL</Label><DebouncedInput id="home_craftsmanship_button_url" name="home_craftsmanship_button_url" value={currentContent.home_craftsmanship_button_url || ''} onChange={(v) => handleFieldChange('home_craftsmanship_button_url', v)} className="bg-background" placeholder="/about"/></div>
                  </>)}
              </div>
              <ImageInput id="home_craftsmanship_image_url" label="Craftsmanship Section Image" value={currentContent.home_craftsmanship_image_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('home_craftsmanship_image_url')} disabled={isSubmitting} />
              <hr/>
              <div><Label htmlFor="home_featured_grid_title">Featured Grid Title</Label><DebouncedInput id="home_featured_grid_title" name="home_featured_grid_title" value={currentContent.home_featured_grid_title || ''} onChange={(v) => handleFieldChange('home_featured_grid_title', v)} className="bg-background" /></div>
              <div><Label htmlFor="home_featured_grid_subtitle">Featured Grid Subtitle</Label><DebouncedInput id="home_featured_grid_subtitle" name="home_featured_grid_subtitle" value={currentContent.home_featured_grid_subtitle || ''} onChange={(v) => handleFieldChange('home_featured_grid_subtitle', v)} className="bg-background" /></div>
              <div className="grid grid-cols-2 gap-4">
                  <ImageInput id="home_featured_grid_image_1_url" label="Grid Image 1" value={currentContent.home_featured_grid_image_1_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('home_featured_grid_image_1_url')} disabled={isSubmitting} />
                  <ImageInput id="home_featured_grid_image_2_url" label="Grid Image 2" value={currentContent.home_featured_grid_image_2_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('home_featured_grid_image_2_url')} disabled={isSubmitting} />
                  <ImageInput id="home_featured_grid_image_3_url" label="Grid Image 3" value={currentContent.home_featured_grid_image_3_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('home_featured_grid_image_3_url')} disabled={isSubmitting} />
                  <ImageInput id="home_featured_grid_image_4_url" label="Grid Image 4" value={currentContent.home_featured_grid_image_4_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('home_featured_grid_image_4_url')} disabled={isSubmitting} />
              </div>
              <hr/>
              <div><Label htmlFor="home_closing_statement_title">Closing Statement Title</Label><DebouncedInput id="home_closing_statement_title" name="home_closing_statement_title" value={currentContent.home_closing_statement_title || ''} onChange={(v) => handleFieldChange('home_closing_statement_title', v)} className="bg-background" /></div>
              <div><Label htmlFor="home_closing_statement_body">Closing Statement Body</Label><DebouncedTextarea id="home_closing_statement_body" name="home_closing_statement_body" value={currentContent.home_closing_statement_body || ''} onChange={(v) => handleFieldChange('home_closing_statement_body', v)} className="bg-background" /></div>
              <ImageInput id="home_closing_statement_image_url" label="Closing Statement Image" value={currentContent.home_closing_statement_image_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('home_closing_statement_image_url')} disabled={isSubmitting} />

            </SimpleAccordionContent>
          </SimpleAccordionItem>
        </Card>

        <Card>
          <SimpleAccordionItem value="about" className="border-b-0">
            <SimpleAccordionTrigger className="p-6 hover:no-underline">
              <CardHeader className="p-0 text-left">
                <CardTitle className="font-headline text-xl text-primary">About Us Page</CardTitle>
                <CardDescription>Edit content for the About Us page.</CardDescription>
              </CardHeader>
            </SimpleAccordionTrigger>
            <SimpleAccordionContent className="px-6 pb-6 space-y-4">
              <div><Label htmlFor="about_title">Page Title</Label><DebouncedInput id="about_title" name="about_title" value={currentContent.about_title || ''} onChange={(v) => handleFieldChange('about_title', v)} className="bg-background" /></div>
              <div><Label htmlFor="about_subtitle">Page Subtitle</Label><DebouncedInput id="about_subtitle" name="about_subtitle" value={currentContent.about_subtitle || ''} onChange={(v) => handleFieldChange('about_subtitle', v)} className="bg-background" /></div>
              <div><Label htmlFor="about_body">Main Body Content</Label><DebouncedTextarea id="about_body" name="about_body" value={currentContent.about_body || ''} onChange={(v) => handleFieldChange('about_body', v)} className="bg-background" rows={8}/></div>
               <ImageInput id="about_image_url" label="Image" value={currentContent.about_image_url} onChange={(id, v) => handleFieldChange(id, v)} onChoose={() => openMediaLibrary('about_image_url')} disabled={isSubmitting} />
            </SimpleAccordionContent>
          </SimpleAccordionItem>
        </Card>

        <Card>
           <SimpleAccordionItem value="other" className="border-b-0">
            <SimpleAccordionTrigger className="p-6 hover:no-underline">
              <CardHeader className="p-0 text-left">
                <CardTitle className="font-headline text-xl text-primary">Other Page Headers</CardTitle>
                <CardDescription>Edit the titles and subtitles for various other pages.</CardDescription>
              </CardHeader>
            </SimpleAccordionTrigger>
            <SimpleAccordionContent className="px-6 pb-6 space-y-4">
                <div><Label htmlFor="shop_title">Shop Page Title</Label><DebouncedInput id="shop_title" name="shop_title" value={currentContent.shop_title || ''} onChange={(v) => handleFieldChange('shop_title', v)} className="bg-background" /></div>
                <div><Label htmlFor="shop_subtitle">Shop Page Subtitle</Label><DebouncedTextarea id="shop_subtitle" name="shop_subtitle" value={currentContent.shop_subtitle || ''} onChange={(v) => handleFieldChange('shop_subtitle', v)} className="bg-background" /></div>
                <hr/>
                <div><Label htmlFor="collections_title">Collections Page Title</Label><DebouncedInput id="collections_title" name="collections_title" value={currentContent.collections_title || ''} onChange={(v) => handleFieldChange('collections_title', v)} className="bg-background" /></div>
                <div><Label htmlFor="collections_subtitle">Collections Page Subtitle</Label><DebouncedTextarea id="collections_subtitle" name="collections_subtitle" value={currentContent.collections_subtitle || ''} onChange={(v) => handleFieldChange('collections_subtitle', v)} className="bg-background" /></div>
                <hr/>
                <div><Label htmlFor="contact_title">Contact Page Title</Label><DebouncedInput id="contact_title" name="contact_title" value={currentContent.contact_title || ''} onChange={(v) => handleFieldChange('contact_title', v)} className="bg-background" /></div>
                <div><Label htmlFor="contact_subtitle">Contact Page Subtitle</Label><DebouncedTextarea id="contact_subtitle" name="contact_subtitle" value={currentContent.contact_subtitle || ''} onChange={(v) => handleFieldChange('contact_subtitle', v)} className="bg-background" /></div>
                <hr/>
                <div><Label htmlFor="faqs_title">FAQs Page Title</Label><DebouncedInput id="faqs_title" name="faqs_title" value={currentContent.faqs_title || ''} onChange={(v) => handleFieldChange('faqs_title', v)} className="bg-background" /></div>
                <div><Label htmlFor="faqs_subtitle">FAQs Page Subtitle</Label><DebouncedTextarea id="faqs_subtitle" name="faqs_subtitle" value={currentContent.faqs_subtitle || ''} onChange={(v) => handleFieldChange('faqs_subtitle', v)} className="bg-background" /></div>
            </SimpleAccordionContent>
          </SimpleAccordionItem>
        </Card>

      </SimpleAccordion>

      <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Content for Current Theme
      </Button>

      <MediaLibraryDialog 
        isOpen={isMediaLibraryOpen}
        onClose={() => setIsMediaLibraryOpen(false)}
        onSelect={onMediaSelect}
      />
    </form>
  );
}

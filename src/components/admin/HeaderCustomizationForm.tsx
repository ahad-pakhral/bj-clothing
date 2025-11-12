
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import type { HeaderConfig, HeaderLink } from '@/types';
import { Loader2, PlusCircle, Trash2, ArrowUp, ArrowDown, Edit } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateSiteSettings, getSiteSettings } from '@/services/homepageConfigService';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '../ui/dialog';
import { getAllCategoryOptions } from '@/services/categoryService';
import { getAllCollectionOptions } from '@/services/collectionService';
import { getAllDropOptions } from '@/services/dropService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const staticPageLinks = [
    { name: 'Shop', href: '/shop' },
    { name: 'Collections', href: '/collections' },
    { name: 'Categories', href: '/categories' },
    { name: 'Drops', href: '/drops' },
    { name: 'Contact Us', href: '/contact-us' },
    { name: 'FAQs', href: '/faqs' },
    { name: 'About Us', href: '/about' },
];

export function HeaderCustomizationForm({ onSaveSuccess, isSubmittingParent }: { onSaveSuccess?: () => void; isSubmittingParent?: boolean; }) {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [links, setLinks] = useState<HeaderLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [currentLink, setCurrentLink] = useState<{ index?: number, data: HeaderLink }>({ data: { text: '', href: '' } });
  const [selectedPresetLink, setSelectedPresetLink] = useState<string>('');

  const [dynamicLinks, setDynamicLinks] = useState<{ name: string, href: string }[]>([]);
  const [loadingDynamicLinks, setLoadingDynamicLinks] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const settings = await getSiteSettings();
        setLinks(settings.headerConfig?.links || []);
      } catch (error) {
        toast({ title: 'Error loading header settings', description: (error as Error).message, variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };

    const loadDynamicLinks = async () => {
        setLoadingDynamicLinks(true);
        try {
            const [categories, collections, drops] = await Promise.all([
                getAllCategoryOptions(),
                getAllCollectionOptions(),
                getAllDropOptions(),
            ]);
            const allLinks = [
                ...categories.map(c => ({ name: `Category: ${c.name}`, href: `/categories/${c.id}` })),
                ...collections.map(c => ({ name: `Collection: ${c.name}`, href: `/collections/${c.id}` })),
                ...drops.map(d => ({ name: `Drop: ${d.name}`, href: `/drops/${d.id}` })),
            ];
            setDynamicLinks(allLinks);
        } catch (error) {
            toast({ title: 'Error loading page links', variant: 'destructive' });
        } finally {
            setLoadingDynamicLinks(false);
        }
    };

    loadData();
    loadDynamicLinks();
  }, [toast]);

  const openLinkDialog = (index?: number) => {
    if (index !== undefined) {
      const link = links[index];
      setCurrentLink({ index, data: link });
      // Check if the href matches any preset/dynamic link
      const allPresetLinks = [...staticPageLinks, ...dynamicLinks];
      const matchingPreset = allPresetLinks.find(l => l.href === link.href);
      setSelectedPresetLink(matchingPreset ? link.href : '');
    } else {
      setCurrentLink({ data: { text: '', href: '' } });
      setSelectedPresetLink('');
    }
    setIsLinkDialogOpen(true);
  };

  const handleSaveLink = () => {
    if (!currentLink.data.text.trim() || !currentLink.data.href.trim()) {
      toast({ title: "Validation Error", description: "Link text and URL cannot be empty.", variant: "destructive" });
      return;
    }
    const newLinks = [...links];
    if (currentLink.index !== undefined) {
      newLinks[currentLink.index] = currentLink.data;
    } else {
      newLinks.push(currentLink.data);
    }
    setLinks(newLinks);
    setIsLinkDialogOpen(false);
  };

  const handleRemoveLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  const handleMoveLink = (index: number, direction: 'up' | 'down') => {
    const newLinks = [...links];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newLinks.length) return;
    [newLinks[index], newLinks[targetIndex]] = [newLinks[targetIndex], newLinks[index]];
    setLinks(newLinks);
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
      const headerConfig: HeaderConfig = { links };
      await updateSiteSettings({ headerConfig });
      toast({ title: "Header Settings Updated", description: "Your changes have been saved." });
      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      toast({ title: "Error Saving Header Settings", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const actualIsSubmitting = isSubmitting || isSubmittingParent;

  if (loading) {
    return <Card><CardHeader><CardTitle>Loading Header Settings...</CardTitle></CardHeader><CardContent><Loader2 className="animate-spin" /></CardContent></Card>;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-xl text-primary">Header Navigation Links</CardTitle>
          <CardDescription>Manage the main navigation links displayed in your website header.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              {links.map((link, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded-md border">
                  <div>
                    <p className="font-medium">{link.text}</p>
                    <p className="text-xs text-muted-foreground">{link.href}</p>
                  </div>
                  <div className="flex items-center">
                    <Button type="button" variant="ghost" size="icon" onClick={() => handleMoveLink(index, 'up')} disabled={index === 0 || actualIsSubmitting}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => handleMoveLink(index, 'down')} disabled={index === links.length - 1 || actualIsSubmitting}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => openLinkDialog(index)} disabled={actualIsSubmitting}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive/80" onClick={() => handleRemoveLink(index)} disabled={actualIsSubmitting}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {links.length === 0 && <p className="text-sm text-center text-muted-foreground py-2">No header links configured.</p>}
            </div>
            <div className="flex items-center gap-4">
              <Button type="button" variant="outline" onClick={() => openLinkDialog()} disabled={actualIsSubmitting}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Link
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={actualIsSubmitting}>
                {actualIsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Header Links
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{currentLink.index !== undefined ? 'Edit' : 'Add'} Header Link</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="link-text">Link Text</Label>
              <Input id="link-text" value={currentLink.data.text} onChange={(e) => setCurrentLink(p => ({ ...p, data: { ...p.data, text: e.target.value } }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="link-href-select">Preset Page</Label>
              <Select 
                value={selectedPresetLink || undefined} 
                onValueChange={(value) => {
                  if (value === "__manual__") {
                    setSelectedPresetLink('');
                    // Keep the current href if it exists, otherwise clear it
                  } else {
                    setSelectedPresetLink(value);
                    setCurrentLink(p => ({ ...p, data: { ...p.data, href: value } }));
                  }
                }}
              >
                <SelectTrigger id="link-href-select">
                  <SelectValue placeholder="Select a preset page..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__manual__">-- Use Manual URL Below --</SelectItem>
                  {staticPageLinks.map(l => <SelectItem key={l.href} value={l.href}>{l.name}</SelectItem>)}
                  {loadingDynamicLinks ? <SelectItem value="__loading__" disabled>Loading dynamic pages...</SelectItem> : (
                    dynamicLinks.map(l => <SelectItem key={l.href} value={l.href}>{l.name}</SelectItem>)
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="link-href">Link URL (Manual)</Label>
              <Input 
                id="link-href" 
                value={selectedPresetLink ? '' : currentLink.data.href} 
                onChange={(e) => {
                  setSelectedPresetLink(''); // Clear preset selection when typing manually
                  setCurrentLink(p => ({ ...p, data: { ...p.data, href: e.target.value } }));
                }} 
                placeholder="/shop or https://..." 
                disabled={!!selectedPresetLink}
              />
              {selectedPresetLink && (
                <p className="text-xs text-muted-foreground">Using preset page. Clear preset selection above to enter manual URL.</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="button" onClick={handleSaveLink}>Save Link</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

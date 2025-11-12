
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SimpleSwitch } from '../ui/simple-switch';
import { useToast } from '@/hooks/use-toast';
import type { FooterConfig, FooterLink } from '@/types';
import { Loader2, PlusCircle, Trash2, GripVertical, Settings2, Link as LinkIcon, Edit } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateSiteSettings, getSiteSettings } from '@/services/homepageConfigService';
import { SimpleAccordion, SimpleAccordionContent, SimpleAccordionItem, SimpleAccordionTrigger } from '../ui/simple-accordion';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from '../ui/dialog';
import { getAllCategoryOptions } from '@/services/categoryService';
import { getAllCollectionOptions } from '@/services/collectionService';
import { getAllDropOptions } from '@/services/dropService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

const MAX_COLUMNS = 4;

const staticPageLinks = [
    { name: 'Shop', href: '/shop'},
    { name: 'Collections', href: '/collections'},
    { name: 'Categories', href: '/categories'},
    { name: 'Drops', href: '/drops'},
    { name: 'Contact Us', href: '/contact-us'},
    { name: 'FAQs', href: '/faqs'},
    { name: 'About Us', href: '/about'},
];


export function FooterCustomizationForm({ onSaveSuccess, isSubmittingParent }: { onSaveSuccess?: () => void; isSubmittingParent?: boolean; }) {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [config, setConfig] = useState<FooterConfig>({ columns: [] });
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [currentLink, setCurrentLink] = useState<{columnIndex: number, linkIndex?: number, data: FooterLink}>({ columnIndex: -1, data: { text: '', href: '' }});
  const [selectedPresetLink, setSelectedPresetLink] = useState<string>('');
  
  const [dynamicLinks, setDynamicLinks] = useState<{name: string, href: string}[]>([]);
  const [loadingDynamicLinks, setLoadingDynamicLinks] = useState(true);

  useEffect(() => {
    const loadData = async () => {
        setLoading(true);
        try {
            const settings = await getSiteSettings();
            const footerConfig = settings.footerConfig;
            // Ensure there's a minimum of 1 column and a max of 4 for the UI
            if (!footerConfig || !footerConfig.columns || footerConfig.columns.length === 0) {
              setConfig({ columns: [{ title: 'Quick Links', links: [] }]});
            } else if (footerConfig.columns.length > MAX_COLUMNS) {
              setConfig({ columns: footerConfig.columns.slice(0, MAX_COLUMNS) });
            } 
            else {
              setConfig(footerConfig);
            }
        } catch (error) {
            toast({ title: 'Error loading footer settings', description: (error as Error).message, variant: 'destructive' });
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
                ...categories.map(c => ({ name: `Category: ${c.name}`, href: `/categories/${c.id}`})),
                ...collections.map(c => ({ name: `Collection: ${c.name}`, href: `/collections/${c.id}`})),
                ...drops.map(d => ({ name: `Drop: ${d.name}`, href: `/drops/${d.id}`})),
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


  const handleColumnTitleChange = (index: number, title: string) => {
    const newColumns = [...config.columns];
    newColumns[index].title = title;
    setConfig({ columns: newColumns });
  };

  const handleAddColumn = () => {
    if (config.columns.length < MAX_COLUMNS) {
      setConfig({ columns: [...config.columns, { title: `New Column ${config.columns.length + 1}`, links: [] }]});
    }
  };
  
  const handleRemoveColumn = (index: number) => {
    setConfig({ columns: config.columns.filter((_, i) => i !== index) });
  };

  const openLinkDialog = (columnIndex: number, linkIndex?: number) => {
    if (linkIndex !== undefined) {
      const link = config.columns[columnIndex].links[linkIndex];
      setCurrentLink({ columnIndex, linkIndex, data: link });
      // Check if the href matches any preset/dynamic link
      const allPresetLinks = [...staticPageLinks, ...dynamicLinks];
      const matchingPreset = allPresetLinks.find(l => l.href === link.href);
      setSelectedPresetLink(matchingPreset ? link.href : '');
    } else {
      setCurrentLink({ columnIndex, data: { text: '', href: '' }});
      setSelectedPresetLink('');
    }
    setIsLinkDialogOpen(true);
  };
  
  const handleSaveLink = () => {
    if (!currentLink.data.text.trim() || !currentLink.data.href.trim()) {
      toast({ title: "Validation Error", description: "Link text and URL cannot be empty.", variant: "destructive" });
      return;
    }
    const newColumns = [...config.columns];
    const targetColumn = newColumns[currentLink.columnIndex];
    
    if (currentLink.linkIndex !== undefined) { // Editing existing link
      targetColumn.links[currentLink.linkIndex] = currentLink.data;
    } else { // Adding new link
      targetColumn.links.push(currentLink.data);
    }
    setConfig({ columns: newColumns });
    setIsLinkDialogOpen(false);
  };
  
  const handleRemoveLink = (columnIndex: number, linkIndex: number) => {
     const newColumns = [...config.columns];
     newColumns[columnIndex].links.splice(linkIndex, 1);
     setConfig({ columns: newColumns });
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
      await updateSiteSettings({ footerConfig: config });
      toast({ title: "Footer Settings Updated", description: "Your changes have been saved." });
      if (onSaveSuccess) onSaveSuccess();
    } catch (error: any) {
      toast({ title: "Error Saving Footer Settings", description: error.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const actualIsSubmitting = isSubmitting || isSubmittingParent;
  
  if (loading) {
    return <Card><CardHeader><CardTitle>Loading Footer Settings...</CardTitle></CardHeader><CardContent><Loader2 className="animate-spin" /></CardContent></Card>
  }

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-xl text-primary">Footer Layout & Links</CardTitle>
        <CardDescription>Manage the columns and links displayed in your website footer.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
            <SimpleAccordion type="multiple" defaultValue={config.columns.map((_, i) => `col-${i}`)} className="w-full space-y-4">
                {config.columns.map((column, colIndex) => (
                    <Card key={colIndex} className="overflow-hidden">
                        <SimpleAccordionItem value={`col-${colIndex}`} className="border-b-0">
                            <SimpleAccordionTrigger className="p-4 hover:no-underline bg-muted/30">
                                <div className="flex items-center gap-2 w-full">
                                    <GripVertical className="text-muted-foreground" />
                                    <span className="font-semibold text-primary">{column.title || `Column ${colIndex + 1}`}</span>
                                </div>
                            </SimpleAccordionTrigger>
                            <SimpleAccordionContent className="p-4 space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor={`col-title-${colIndex}`}>Column Title</Label>
                                    <Input 
                                        id={`col-title-${colIndex}`} 
                                        value={column.title}
                                        onChange={(e) => handleColumnTitleChange(colIndex, e.target.value)}
                                        placeholder="e.g., Shop"
                                        disabled={actualIsSubmitting}
                                    />
                                </div>
                                <div className="space-y-2">
                                  <Label>Links</Label>
                                  {column.links.length > 0 ? (
                                    <div className="space-y-2">
                                      {column.links.map((link, linkIndex) => (
                                        <div key={linkIndex} className="flex items-center justify-between p-2 bg-background rounded-md border">
                                           <div>
                                             <p className="font-medium">{link.text}</p>
                                             <p className="text-xs text-muted-foreground">{link.href}</p>
                                          </div>
                                          <div className="flex items-center">
                                            <Button variant="ghost" size="icon" onClick={() => openLinkDialog(colIndex, linkIndex)} disabled={actualIsSubmitting}>
                                              <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive/80" onClick={() => handleRemoveLink(colIndex, linkIndex)} disabled={actualIsSubmitting}>
                                              <Trash2 className="h-4 w-4" />
                                            </Button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : <p className="text-sm text-muted-foreground text-center py-2">No links in this column.</p>}
                                  <Button type="button" variant="outline" size="sm" onClick={() => openLinkDialog(colIndex)} disabled={actualIsSubmitting}>
                                    <PlusCircle className="mr-2 h-4 w-4" /> Add Link
                                  </Button>
                                </div>
                                <Button type="button" variant="destructive-outline" size="sm" onClick={() => handleRemoveColumn(colIndex)} disabled={actualIsSubmitting}>
                                    Remove Column
                                </Button>
                            </SimpleAccordionContent>
                        </SimpleAccordionItem>
                    </Card>
                ))}
            </SimpleAccordion>

            {config.columns.length < MAX_COLUMNS && (
              <Button type="button" variant="outline" onClick={handleAddColumn} disabled={actualIsSubmitting}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Column
              </Button>
            )}

            <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={actualIsSubmitting}>
                {actualIsSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Footer Settings
            </Button>
        </form>
      </CardContent>
    </Card>
    
    <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{currentLink.linkIndex !== undefined ? 'Edit' : 'Add'} Footer Link</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label htmlFor="link-text">Link Text</Label>
                    <Input id="link-text" value={currentLink.data.text} onChange={(e) => setCurrentLink(p => ({...p, data: {...p.data, text: e.target.value}}))} />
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
                          setCurrentLink(p => ({...p, data: {...p.data, href: value}}));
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
                        setCurrentLink(p => ({...p, data: {...p.data, href: e.target.value}}));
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

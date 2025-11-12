
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SimpleSwitch } from '../ui/simple-switch';
import { useToast } from '@/hooks/use-toast';
import { getHomepageConfig, updateHomepageConfig } from '@/services/homepageConfigService';
import { getAllCategoryOptions } from '@/services/categoryService';
import { getAllCollectionOptions } from '@/services/collectionService';
import { getAllDropOptions } from '@/services/dropService';
import type { HomepageConfigInput, SelectOption } from '@/types';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/ui/input';
import { MediaLibraryDialog } from '@/components/admin/MediaGalleryManager';

const MAX_FEATURED_CATEGORIES = 3;

export function HomepageCustomizationForm() {
  const { toast } = useToast();
  const { currentUser } = useAuth();
  const [config, setConfig] = useState<HomepageConfigInput>({
    heroImageURL: '',
    showFeaturedCollection: true,
    featuredCollectionId: null,
    showFeaturedDrop: true,
    featuredDropId: null,
    showFeaturedCategories: true,
    featuredCategoryIds: [],
  });
  const [initialLoading, setInitialLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);

  const [availableCategories, setAvailableCategories] = useState<SelectOption[]>([]);
  const [availableCollections, setAvailableCollections] = useState<SelectOption[]>([]);
  const [availableDrops, setAvailableDrops] = useState<SelectOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setInitialLoading(true);
      setOptionsLoading(true);
      try {
        const [currentConfig, categories, collections, drops] = await Promise.all([
          getHomepageConfig(), 
          getAllCategoryOptions(),
          getAllCollectionOptions(),
          getAllDropOptions(),
        ]);

        if (currentConfig) {
          setConfig({
            heroImageURL: currentConfig.heroImageURL || '',
            showFeaturedCollection: currentConfig.showFeaturedCollection === undefined ? true : currentConfig.showFeaturedCollection,
            featuredCollectionId: currentConfig.featuredCollectionId,
            showFeaturedDrop: currentConfig.showFeaturedDrop === undefined ? true : currentConfig.showFeaturedDrop,
            featuredDropId: currentConfig.featuredDropId,
            showFeaturedCategories: currentConfig.showFeaturedCategories === undefined ? true : currentConfig.showFeaturedCategories,
            featuredCategoryIds: currentConfig.featuredCategoryIds || [],
          });
        }
        setAvailableCategories(categories);
        setAvailableCollections(collections);
        setAvailableDrops(drops);
      } catch (error) {
        toast({ title: "Error Loading Data", description: (error as Error).message, variant: "destructive" });
      } finally {
        setInitialLoading(false);
        setOptionsLoading(false);
      }
    };
    loadData();
  }, [toast]);

  const handleSwitchChange = (field: keyof Pick<HomepageConfigInput, 'showFeaturedCollection' | 'showFeaturedDrop' | 'showFeaturedCategories'>, checked: boolean) => {
    setConfig(prev => ({ ...prev, [field]: checked }));
  };

  const handleSelectChange = (field: keyof Pick<HomepageConfigInput, 'featuredCollectionId' | 'featuredDropId'>, value: string) => {
    setConfig(prev => ({ ...prev, [field]: value === 'none' ? null : value }));
  };

  const handleCategorySelectChange = (index: number, value: string) => {
    setConfig(prev => {
      const newCategoryIds = [...(prev.featuredCategoryIds || [])];
      if (value === 'none') {
        newCategoryIds.splice(index, 1); 
      } else {
        if (newCategoryIds.filter((id, i) => i !== index && id === value).length > 0) {
            toast({title: "Duplicate Selection", description: "This category is already selected in another slot.", variant: "destructive"});
            return prev;
        }
        newCategoryIds[index] = value;
      }
      return { ...prev, featuredCategoryIds: newCategoryIds.filter(id => id) };
    });
  };
  
  const handleAddCategorySlot = () => {
    setConfig(prev => ({
        ...prev,
        featuredCategoryIds: [...(prev.featuredCategoryIds || []), ''] 
    }));
  };

  const handleRemoveCategorySlot = (index: number) => {
    setConfig(prev => ({
        ...prev,
        featuredCategoryIds: (prev.featuredCategoryIds || []).filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const userRole = currentUser?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'super_admin') {
      toast({ title: "Permission Denied", description: "You do not have permission to perform this action.", variant: "destructive" });
      return;
    }
    if (!config.heroImageURL || config.heroImageURL.trim() === '') {
        toast({ title: "Validation Error", description: "Please provide a URL for the Hero Section Image.", variant: "destructive" });
        return;
    }
    setIsSubmitting(true);
    try {
      const configToSave: HomepageConfigInput = {
        ...config,
        heroImageURL: config.heroImageURL || null,
        featuredCollectionId: config.featuredCollectionId || null,
        featuredDropId: config.featuredDropId || null,
        featuredCategoryIds: (config.featuredCategoryIds || []).filter(id => id && id !== 'none'),
      };
      
      await updateHomepageConfig(configToSave);

      toast({ title: "Homepage Configuration Updated", description: "Your changes have been saved." });
    } catch (error: any) {
      toast({ title: "Error Saving Configuration", description: (error as Error).message, variant: "destructive", duration: 10000 });
      console.error("Error saving homepage config (client-side):", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="ml-2 text-muted-foreground">Loading homepage settings...</p>
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline text-2xl text-primary">Homepage Layout & Content</CardTitle>
          <CardDescription>Control which sections and items appear on your homepage.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            
            <div className="space-y-3 p-4 border rounded-md shadow-sm">
                 <Label htmlFor="heroImageURL">Hero Section Image*</Label>
                 <div className="flex items-center gap-2">
                    <Input
                      id="heroImageURL"
                      name="heroImageURL"
                      type="text"
                      value={config.heroImageURL || ''}
                      onChange={(e) => setConfig(prev => ({...prev, heroImageURL: e.target.value}))}
                      className="bg-background"
                      placeholder="/media/image-name.jpg or full URL"
                      disabled={isSubmitting}
                      required
                    />
                    <Button type="button" variant="outline" onClick={() => setIsMediaLibraryOpen(true)} disabled={isSubmitting}>
                        Choose...
                    </Button>
                  </div>
                  {config.heroImageURL && (
                    <div className="mt-2 border rounded-md p-2 w-24 h-24 relative">
                        <Image
                            src={config.heroImageURL}
                            alt="Hero Image Preview"
                            fill
                            sizes="(max-width: 768px) 25vw, 20vw"
                            className="object-cover rounded-md"
                        />
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">Add new images via the Media page, then select from the library.</p>
            </div>

            <div className="space-y-3 p-4 border rounded-md shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="showFeaturedCollection" className="text-lg font-semibold text-foreground">Featured Collection</Label>
                <SimpleSwitch
                  id="showFeaturedCollection"
                  checked={config.showFeaturedCollection}
                  onCheckedChange={(checked) => handleSwitchChange('showFeaturedCollection', checked)}
                  disabled={isSubmitting}
                />
              </div>
              {config.showFeaturedCollection && (
                <div>
                  <Label htmlFor="featuredCollectionId">Select Collection</Label>
                  <Select
                    value={config.featuredCollectionId || 'none'}
                    onValueChange={(value) => handleSelectChange('featuredCollectionId', value)}
                    disabled={isSubmitting || optionsLoading}
                  >
                    <SelectTrigger id="featuredCollectionId" className="bg-background">
                      <SelectValue placeholder={optionsLoading ? "Loading collections..." : "Select a collection"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {availableCollections.map(col => <SelectItem key={col.id} value={col.id}>{col.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-3 p-4 border rounded-md shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="showFeaturedDrop" className="text-lg font-semibold text-foreground">Latest Drop</Label>
                <SimpleSwitch
                  id="showFeaturedDrop"
                  checked={config.showFeaturedDrop}
                  onCheckedChange={(checked) => handleSwitchChange('showFeaturedDrop', checked)}
                  disabled={isSubmitting}
                />
              </div>
              {config.showFeaturedDrop && (
                <div>
                  <Label htmlFor="featuredDropId">Select Drop</Label>
                  <Select
                    value={config.featuredDropId || 'none'}
                    onValueChange={(value) => handleSelectChange('featuredDropId', value)}
                    disabled={isSubmitting || optionsLoading}
                  >
                    <SelectTrigger id="featuredDropId" className="bg-background">
                      <SelectValue placeholder={optionsLoading ? "Loading drops..." : "Select a drop"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {availableDrops.map(drop => <SelectItem key={drop.id} value={drop.id}>{drop.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-3 p-4 border rounded-md shadow-sm">
              <div className="flex items-center justify-between">
                <Label htmlFor="showFeaturedCategories" className="text-lg font-semibold text-foreground">Featured Categories (Max {MAX_FEATURED_CATEGORIES})</Label>
                <SimpleSwitch
                  id="showFeaturedCategories"
                  checked={config.showFeaturedCategories}
                  onCheckedChange={(checked) => handleSwitchChange('showFeaturedCategories', checked)}
                  disabled={isSubmitting}
                />
              </div>
              {config.showFeaturedCategories && (
                <div className="space-y-4">
                  {(config.featuredCategoryIds || []).slice(0, MAX_FEATURED_CATEGORIES).map((catId, index) => (
                    <div key={index} className="flex items-end gap-2">
                      <div className="flex-grow">
                        <Label htmlFor={`featuredCategoryId-${index}`}>Category Slot {index + 1}</Label>
                        <Select
                          value={catId || 'none'}
                          onValueChange={(value) => handleCategorySelectChange(index, value)}
                          disabled={isSubmitting || optionsLoading}
                        >
                          <SelectTrigger id={`featuredCategoryId-${index}`} className="bg-background">
                            <SelectValue placeholder={optionsLoading ? "Loading categories..." : "Select a category"} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">None (Clear Slot)</SelectItem>
                            {availableCategories.map(cat => 
                              <SelectItem 
                                  key={cat.id} 
                                  value={cat.id}
                                  disabled={(config.featuredCategoryIds || []).some((selectedId, selectedIndex) => selectedIndex !== index && selectedId === cat.id)}
                              >
                                  {cat.name}
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                      <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveCategorySlot(index)} className="text-destructive" disabled={isSubmitting}>Remove</Button>
                    </div>
                  ))}
                  {(config.featuredCategoryIds || []).length < MAX_FEATURED_CATEGORIES && (
                    <Button type="button" variant="outline" size="sm" onClick={handleAddCategorySlot} disabled={isSubmitting || optionsLoading}>
                      Add Category Slot
                    </Button>
                  )}
                   <p className="text-xs text-muted-foreground">
                      Select 'None' to clear a slot. You can feature up to {MAX_FEATURED_CATEGORIES} categories.
                  </p>
                </div>
              )}
            </div>

            <Button type="submit" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting || initialLoading || optionsLoading}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Homepage Settings
            </Button>
          </form>
        </CardContent>
      </Card>
       <MediaLibraryDialog
        isOpen={isMediaLibraryOpen}
        onClose={() => setIsMediaLibraryOpen(false)}
        onSelect={(path) => {
            setConfig(prev => ({...prev, heroImageURL: path}));
            setIsMediaLibraryOpen(false);
        }}
      />
    </>
  );
}

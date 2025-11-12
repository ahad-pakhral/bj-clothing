
'use client';

import type { Product, ProductVariant, SelectOption, Category, Collection, Drop } from '@/types';
import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Loader2, PlusCircle, Save, GripVertical, Trash2 } from 'lucide-react';
import { ScrollArea } from '../ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { MediaLibraryDialog } from '@/components/admin/MediaGalleryManager';

import { getAllCategoryOptions } from '@/services/categoryService';
import { getAllCollectionOptions } from '@/services/collectionService';
import { getAllDropOptions } from '@/services/dropService';
import { SimpleSwitch } from '../ui/simple-switch';
import { cn } from '@/lib/utils';

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: Product | null;
  onSave: (product: Product, status: 'draft' | 'published') => Promise<void>;
  isSubmitting?: boolean;
}

interface ProductFormState {
  name: string;
  price: number;
  originalPrice: number;
  isDiscounted: boolean;
  image: string;
  images: string[];
  categoryId: string | undefined; 
  collectionId: string | undefined; 
  dropId: string | undefined; 
  description: string;
  materialsStr: string;
  occasion: string;
  availableColorsStr: string;
  availableSizesStr: string;
  variantStocks: Record<string, string>;
  status?: 'draft' | 'published';
}

const initialProductFormState: ProductFormState = {
  name: '',
  price: 0,
  originalPrice: 0,
  isDiscounted: false,
  image: '',
  images: [],
  categoryId: undefined,
  collectionId: undefined,
  dropId: undefined,
  description: '',
  materialsStr: '',
  occasion: '',
  availableColorsStr: '',
  availableSizesStr: '',
  variantStocks: {},
  status: 'draft',
};

type ManageableEntityType = 'category' | 'collection' | 'drop';


export function ProductForm({ isOpen, onClose, productToEdit, onSave, isSubmitting }: ProductFormProps) {
  const [formState, setFormState] = useState<ProductFormState>(initialProductFormState);
  const { toast } = useToast();
  const { currentUser } = useAuth();
  
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [collections, setCollections] = useState<SelectOption[]>([]);
  const [drops, setDrops] = useState<SelectOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState({ category: false, collection: false, drop: false });
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<'main' | 'gallery'>('main');

  const fetchAllOptions = async () => {
    setOptionsLoading(prev => ({ ...prev, category: true, collection: true, drop: true }));
    try {
      const [fetchedCategories, fetchedCollections, fetchedDrops] = await Promise.all([
        getAllCategoryOptions(),
        getAllCollectionOptions(),
        getAllDropOptions()
      ]);
      setCategories(fetchedCategories);
      setCollections(fetchedCollections);
      setDrops(fetchedDrops);
    } catch (error) {
      toast({ title: "Error Fetching Options", description: (error as Error).message, variant: "destructive" });
    } finally {
      setOptionsLoading(prev => ({ ...prev, category: false, collection: false, drop: false }));
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchAllOptions();
      if (productToEdit) {
        const newVariantStocks: Record<string, string> = {};
        productToEdit.variants?.forEach(variant => {
          newVariantStocks[`${variant.color}_${variant.size}`] = String(variant.stock);
        });
        
        const isDiscounted = productToEdit.originalPrice != null && productToEdit.originalPrice > productToEdit.price;

        setFormState({
          name: productToEdit.name || '',
          isDiscounted: isDiscounted,
          originalPrice: isDiscounted ? productToEdit.originalPrice! : productToEdit.price,
          price: isDiscounted ? productToEdit.price : 0,
          image: productToEdit.image || '',
          images: productToEdit.images || [],
          categoryId: productToEdit.categoryId || undefined,
          collectionId: productToEdit.collectionId || undefined,
          dropId: productToEdit.dropId || undefined,
          description: productToEdit.description || '',
          materialsStr: productToEdit.materials?.join(', ') || '',
          occasion: productToEdit.occasion || '',
          availableColorsStr: productToEdit.availableColors?.join(', ') || '',
          availableSizesStr: productToEdit.availableSizes?.join(', ') || '',
          variantStocks: newVariantStocks,
          status: productToEdit.status || 'draft',
        });
      } else {
        setFormState(initialProductFormState);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productToEdit, isOpen]);
  
  const parsedColors = useMemo(() => formState.availableColorsStr.split(',').map(s => s.trim()).filter(s => s), [formState.availableColorsStr]);
  const parsedSizes = useMemo(() => formState.availableSizesStr.split(',').map(s => s.trim()).filter(s => s), [formState.availableSizesStr]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'price' || name === 'originalPrice') {
      const parsedValue = value === '' ? 0 : parseFloat(value);
      setFormState(prev => ({ ...prev, [name]: isNaN(parsedValue) ? prev[name] : Math.max(0, parsedValue) }));
    } else {
      setFormState(prev => ({ ...prev, [name]: value }));
    }
  };
  
  const handleSelectChange = (name: 'categoryId' | 'collectionId' | 'dropId', value: string) => {
    setFormState(prev => ({ ...prev, [name]: value === 'none' ? undefined : value }));
  };
  
  const handleVariantStockChange = (color: string, size: string, stockValue: string) => {
    setFormState(prev => ({ ...prev, variantStocks: { ...prev.variantStocks, [`${color}_${size}`]: stockValue }}));
  };

  const openMediaLibrary = (target: 'main' | 'gallery') => {
    setMediaTarget(target);
    setIsMediaLibraryOpen(true);
  };

  const onMediaSelect = (path: string) => {
    if (mediaTarget === 'main') {
      setFormState(prev => ({...prev, image: path}));
    } else {
      if (formState.images.includes(path)) {
        toast({ title: "Image Already Added", description: "This image is already in the gallery.", variant: "default" });
        return;
      }
      setFormState(prev => ({...prev, images: [...prev.images, path]}));
    }
    setIsMediaLibraryOpen(false);
  };

  const removeGalleryImage = (index: number) => {
    setFormState(prev => ({...prev, images: prev.images.filter((_, i) => i !== index)}));
  };

  const renderEntitySelect = (
    label: string,
    entityType: ManageableEntityType,
    options: SelectOption[],
    currentValue: string | undefined,
    isLoadingFlag: boolean
  ) => {
    const fieldName = entityType === 'category' ? 'categoryId' : (entityType === 'collection' ? 'collectionId' : 'dropId');
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor={fieldName}>{label}{fieldName === 'categoryId' ? '*' : ''}</Label>
           <p className="text-xs text-muted-foreground">Add new via the sidebar.</p>
        </div>
        <Select value={currentValue || 'none'} onValueChange={(value) => handleSelectChange(fieldName as any, value)} disabled={isSubmitting || isLoadingFlag}>
          <SelectTrigger id={fieldName} className="bg-background">
            <SelectValue placeholder={isLoadingFlag ? "Loading..." : `Select ${label.toLowerCase()}`} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            {isLoadingFlag && <SelectItem value="loading" disabled>Loading...</SelectItem>}
            {!isLoadingFlag && options.length === 0 && <SelectItem value="no-options" disabled>No {label.toLowerCase()} available</SelectItem>}
            {options.map(opt => (<SelectItem key={opt.id} value={opt.id}>{opt.name}</SelectItem>))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    const userRole = currentUser?.role?.toLowerCase();
    if (userRole !== 'admin' && userRole !== 'super_admin') {
      toast({ title: "Permission Denied", variant: "destructive" }); return;
    }
    
    let finalPrice: number;
    let finalOriginalPrice: number | null = null;

    if (formState.isDiscounted) {
        if (formState.price >= formState.originalPrice) {
            toast({ title: "Validation Error", description: "Discounted price must be less than the original price.", variant: "destructive" });
            return;
        }
        finalPrice = formState.price;
        finalOriginalPrice = formState.originalPrice;
    } else {
        finalPrice = formState.originalPrice;
        finalOriginalPrice = null;
    }

    if (status === 'published') {
      if (!formState.name.trim()) {
        toast({ title: "Validation Error", description: "Product name is required to publish.", variant: "destructive" });
        return;
      }
      if (finalPrice <= 0 || !formState.categoryId) {
        toast({ title: "Validation Error", description: "A valid price and a Category must be selected to publish.", variant: "destructive" });
        return;
      }
      if (!formState.image) {
        toast({ title: "Validation Error", description: "A main product image is required to publish a product.", variant: "destructive" });
        return;
      }
    }


    const materialsArray = formState.materialsStr.split(',').map(s => s.trim()).filter(s => s);
    const variants: ProductVariant[] = [];
    if (parsedColors.length > 0 && parsedSizes.length > 0) {
      parsedColors.forEach(color => parsedSizes.forEach(size => {
        const stock = parseInt(formState.variantStocks[`${color}_${size}`] || '0', 10);
        variants.push({ color, size, stock: isNaN(stock) ? 0 : Math.max(0, stock), id: `${productToEdit?.id || 'new'}_${color}_${size}`});
      }));
    } else if (parsedColors.length > 0) {
        parsedColors.forEach(color => {
            const stock = parseInt(formState.variantStocks[`${color}_N/A`] || '0', 10);
            variants.push({ color, size: "N/A", stock: isNaN(stock) ? 0 : Math.max(0, stock), id: `${productToEdit?.id || 'new'}_${color}_na`});
        });
    } else if (parsedSizes.length > 0) {
        parsedSizes.forEach(size => {
            const stock = parseInt(formState.variantStocks[`N/A_${size}`] || '0', 10);
            variants.push({ color: "N/A", size, stock: isNaN(stock) ? 0 : Math.max(0, stock), id: `${productToEdit?.id || 'new'}_na_${size}`});
        });
    } else {
      const stock = parseInt(formState.variantStocks['N/A_N/A'] || '0', 10);
      if (!isNaN(stock) && stock >= 0 || (productToEdit && productToEdit.variants?.some(v => v.color === "N/A" && v.size === "N/A")) ) {
        variants.push({ color: "N/A", size: "N/A", stock: isNaN(stock) ? 0 : Math.max(0, stock), id: `${productToEdit?.id || 'new'}_na_na`});
      }
    }
    
    const productToSave: Product = {
      id: productToEdit?.id || '', 
      name: formState.name,
      price: finalPrice,
      originalPrice: finalOriginalPrice,
      image: formState.image,
      images: formState.images,
      categoryId: formState.categoryId,
      collectionId: formState.collectionId,
      dropId: formState.dropId,
      description: formState.description,
      materials: materialsArray,
      occasion: formState.occasion,
      availableColors: parsedColors,
      availableSizes: parsedSizes,
      variants,
      status: status,
      createdAt: productToEdit?.createdAt || new Date(), // Preserve original or set new
      updatedAt: new Date(),
    };
    await onSave(productToSave, status);
  };
  
  const formId = "product-form-dialog";

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => {
        // Don't close if media library is open or form is submitting
        if (!open && !isSubmitting && !isMediaLibraryOpen) {
          onClose();
        }
      }}>
        <DialogContent className="sm:max-w-2xl md:max-w-4xl bg-card flex flex-col max-h-[90vh]">
          <DialogHeader className="shrink-0">
            <DialogTitle className="font-headline text-primary">{productToEdit ? 'Edit Product' : 'Add New Product'}</DialogTitle>
            <DialogDescription>{productToEdit ? 'Update product details.' : 'Fill in details.'}</DialogDescription>
          </DialogHeader>

          <form id={formId} onSubmit={(e) => e.preventDefault()} className="flex-grow min-h-0 overflow-y-auto p-4 pr-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
              <div className="space-y-4">
                <div><Label htmlFor="name">Name*</Label><Input id="name" name="name" value={formState.name} onChange={handleChange} className="bg-background" required disabled={isSubmitting} /></div>
                <div><Label htmlFor="description">Description</Label><Textarea id="description" name="description" value={formState.description} onChange={handleChange} className="bg-background" disabled={isSubmitting} /></div>
                
                <Card className="!mt-6">
                    <CardContent className="pt-6 space-y-4">
                        <div className="flex items-center space-x-2">
                          <SimpleSwitch
                            id="isDiscounted"
                            checked={formState.isDiscounted}
                            onCheckedChange={(checked) => setFormState(prev => ({...prev, isDiscounted: checked}))}
                            disabled={isSubmitting}
                          />
                          <Label htmlFor="isDiscounted">Enable Discount</Label>
                        </div>
                        
                        <div className={cn("grid grid-cols-2 gap-4 transition-opacity")}>
                           <div className="space-y-2">
                                <Label htmlFor="originalPrice">Original Price*</Label>
                                <Input id="originalPrice" name="originalPrice" type="number" value={formState.originalPrice} onChange={handleChange} className="bg-background" required min="0.01" step="0.01" disabled={isSubmitting} />
                            </div>
                            <div className={cn("space-y-2", !formState.isDiscounted && "opacity-50 pointer-events-none")}>
                                <Label htmlFor="price">Discounted Price*</Label>
                                <Input id="price" name="price" type="number" value={formState.price} onChange={handleChange} className="bg-background" required min="0" step="0.01" disabled={isSubmitting || !formState.isDiscounted} />
                            </div>
                        </div>
                         {!formState.isDiscounted && <p className="text-xs text-muted-foreground pt-2">The Original Price will be used as the main price.</p>}
                         {formState.isDiscounted && <p className="text-xs text-muted-foreground pt-2">The Discounted Price will be the main price. Original Price is shown as a comparison.</p>}
                    </CardContent>
                </Card>

                <div className="space-y-2">
                  <Label htmlFor="image">Main Product Image*</Label>
                   <div className="flex items-center gap-2">
                    <Input
                      id="image"
                      name="image" 
                      type="text" 
                      value={formState.image} 
                      onChange={handleChange} 
                      className="bg-background" 
                      placeholder="/media/image-name.jpg or full URL" 
                      disabled={isSubmitting}
                    />
                     <Button type="button" variant="outline" onClick={() => openMediaLibrary('main')} disabled={isSubmitting}>
                        Choose...
                    </Button>
                  </div>
                  {formState.image && (
                    <div className="mt-2 border rounded-md p-2 w-24 h-24 relative">
                        <Image
                            src={formState.image}
                            alt="Image Preview"
                            fill
                            sizes="(max-width: 768px) 25vw, 20vw"
                            className="object-cover rounded-md"
                        />
                    </div>
                  )}
                </div>

                {renderEntitySelect("Category", "category", categories, formState.categoryId, optionsLoading.category)}
                {renderEntitySelect("Collection", "collection", collections, formState.collectionId, optionsLoading.collection)}
                {renderEntitySelect("Drop", "drop", drops, formState.dropId, optionsLoading.drop)}

                <div><Label htmlFor="materialsStr">Materials (comma-separated)</Label><Input id="materialsStr" name="materialsStr" value={formState.materialsStr} onChange={handleChange} className="bg-background" placeholder="e.g., Leather, Velvet" disabled={isSubmitting} /></div>
                <div><Label htmlFor="occasion">Occasion</Label><Input id="occasion" name="occasion" value={formState.occasion} onChange={handleChange} className="bg-background" placeholder="e.g., Wedding, Formal" disabled={isSubmitting} /></div>
              </div>

              <div className="space-y-4">
                <Card>
                  <CardHeader><CardTitle className="text-lg text-primary">Image Gallery</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    <Button type="button" variant="outline" className="w-full" onClick={() => openMediaLibrary('gallery')} disabled={isSubmitting}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Gallery Image
                    </Button>
                    {formState.images.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {formState.images.map((imgSrc, index) => (
                          <div key={`${imgSrc}-${index}`} className="relative group aspect-square">
                            <Image src={imgSrc} alt={`Gallery image ${index + 1}`} fill sizes="(max-width: 768px) 33vw, 25vw" className="object-cover rounded-md border" />
                            <Button type="button" variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeGalleryImage(index)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                    {formState.images.length === 0 && <p className="text-xs text-center text-muted-foreground py-2">No additional gallery images.</p>}
                  </CardContent>
                </Card>
                <Card><CardHeader><CardTitle className="text-lg text-primary">Define Options</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div><Label htmlFor="availableColorsStr">Available Colors (comma-separated)</Label><Input id="availableColorsStr" name="availableColorsStr" value={formState.availableColorsStr} onChange={handleChange} className="bg-background" placeholder="e.g., Black, Brown" disabled={isSubmitting} /></div>
                    <div><Label htmlFor="availableSizesStr">Available Sizes (comma-separated)</Label><Input id="availableSizesStr" name="availableSizesStr" value={formState.availableSizesStr} onChange={handleChange} className="bg-background" placeholder="e.g., 7, 8, 9" disabled={isSubmitting} /></div>
                  </CardContent>
                </Card>
                <Card><CardHeader><CardTitle className="text-lg text-primary">Variant Inventory</CardTitle></CardHeader>
                  <CardContent>
                    {parsedColors.length === 0 && parsedSizes.length === 0 && (<div><Label htmlFor="variantStocks_N/A_N/A">Stock (if no colors/sizes)</Label><Input id="variantStocks_N/A_N/A" type="number" value={formState.variantStocks['N/A_N/A'] || ''} onChange={(e) => handleVariantStockChange('N/A', 'N/A', e.target.value)} className="bg-background mt-1" placeholder="Enter stock" disabled={isSubmitting} min="0"/></div>)}
                    {parsedColors.length > 0 && parsedSizes.length === 0 && (<div className="space-y-2"><p className="text-sm text-muted-foreground">Stock for each color (Size: N/A):</p><ScrollArea type="auto" className="max-h-[150px]"><div className="space-y-1 pr-2">{parsedColors.map(color => (<div key={color} className="flex items-center justify-between gap-2 p-1"><Label htmlFor={`variantStock_${color}_N/A`} className="whitespace-nowrap flex-shrink-0">{color}</Label><Input id={`variantStock_${color}_N/A`} type="number" min="0" value={formState.variantStocks[`${color}_N/A`] || ''} onChange={(e) => handleVariantStockChange(color, 'N/A', e.target.value)} className="bg-background h-8 w-20 flex-shrink-0" placeholder="Stock" disabled={isSubmitting}/></div>))}</div></ScrollArea></div>)}
                    {parsedColors.length === 0 && parsedSizes.length > 0 && (<div className="space-y-2"><p className="text-sm text-muted-foreground">Stock for each size (Color: N/A):</p><ScrollArea type="auto" className="max-h-[150px]"><div className="space-y-1 pr-2">{parsedSizes.map(size => (<div key={size} className="flex items-center justify-between gap-2 p-1"><Label htmlFor={`variantStock_N/A_${size}`} className="whitespace-nowrap flex-shrink-0">{size}</Label><Input id={`variantStock_N/A_${size}`} type="number" min="0" value={formState.variantStocks[`N/A_${size}`] || ''} onChange={(e) => handleVariantStockChange('N/A', size, e.target.value)} className="bg-background h-8 w-20 flex-shrink-0" placeholder="Stock" disabled={isSubmitting}/></div>))}</div></ScrollArea></div>)}
                    {parsedColors.length > 0 && parsedSizes.length > 0 && (<div className="flex flex-col space-y-3"><p className="text-sm text-muted-foreground shrink-0">Stock for each color & size:</p><ScrollArea className="flex-grow min-h-0 max-h-[200px] overflow-y-scroll pr-2" type="scroll"><div className="space-y-3 ">{parsedColors.map(color => (<div key={color} className="space-y-1.5 p-2 border rounded-md bg-muted/20"><h4 className="font-medium text-sm">{color}</h4>{parsedSizes.map(size => (<div key={`${color}-${size}`} className="flex items-center justify-between gap-2"><Label htmlFor={`variantStock_${color}_${size}`} className="text-xs whitespace-nowrap flex-shrink-0">{size}:</Label><Input id={`variantStock_${color}_${size}`} type="number" min="0" value={formState.variantStocks[`${color}_${size}`] || ''} onChange={(e) => handleVariantStockChange(color, size, e.target.value)} className="bg-background h-8 w-20 flex-shrink-0" placeholder="Stock" disabled={isSubmitting}/></div>))}</div>))}</div></ScrollArea></div>)}
                    {(parsedColors.length === 0 && parsedSizes.length === 0 && !(productToEdit?.variants?.find(v => v.color === "N/A" && v.size === "N/A") && (formState.variantStocks['N/A_N/A'] || '0') !== '0')) && (<p className="text-xs text-muted-foreground mt-2">Define colors/sizes for variant inventory, or set general stock above.</p>)}
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>

          <DialogFooter className="shrink-0 border-t pt-4 flex-col sm:flex-row sm:justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <div className="flex flex-col sm:flex-row gap-2">
                <Button type="button" variant="secondary" onClick={() => handleSubmit('draft')} disabled={isSubmitting} className="w-full sm:w-auto">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {productToEdit?.status === 'published' ? 'Move to Draft' : 'Save Draft'}
                </Button>
                <Button type="button" onClick={() => handleSubmit('published')} className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? 'Publishing...' : 'Publish'}
                </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <MediaLibraryDialog
        isOpen={isMediaLibraryOpen}
        onClose={() => setIsMediaLibraryOpen(false)}
        onSelect={onMediaSelect}
      />
    </>
  );
}




'use client';

import type { Category, CategoryDataInput } from '@/types';
import { useState, useEffect } from 'react';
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
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { MediaLibraryDialog } from '@/components/admin/MediaGalleryManager';

interface CategoryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  categoryToEdit?: Category | null;
  onSave: (categoryData: CategoryDataInput, id?: string) => Promise<void>;
  isSubmitting?: boolean;
}

const initialFormState: CategoryDataInput = {
  name: '',
  description: '',
  heroImage: '',
  status: 'draft',
};

export function CategoryDialog({ isOpen, onClose, categoryToEdit, onSave, isSubmitting }: CategoryDialogProps) {
  const [formState, setFormState] = useState<CategoryDataInput>(initialFormState);
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (categoryToEdit) {
        setFormState({
          name: categoryToEdit.name,
          description: categoryToEdit.description || '',
          heroImage: categoryToEdit.heroImage || '',
          status: categoryToEdit.status || 'draft',
        });
      } else {
        setFormState(initialFormState);
      }
    }
  }, [categoryToEdit, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectFromLibrary = (path: string) => {
    setFormState(prev => ({ ...prev, heroImage: path }));
    setIsMediaLibraryOpen(false);
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    if (!formState.name.trim()) {
      toast({ title: "Validation Error", description: "Category name is required to save a draft or publish.", variant: "destructive" });
      return;
    }
    await onSave({ ...formState, status }, categoryToEdit?.id);
  };
  
  const formId = "category-dialog-form";

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => {
        // Don't close if media library is open or form is submitting
        if (!open && !isSubmitting && !isMediaLibraryOpen) {
          onClose();
        }
      }}>
        <DialogContent className="sm:max-w-lg bg-card">
          <DialogHeader>
            <DialogTitle className="font-headline text-primary">{categoryToEdit ? 'Edit Category' : 'Add New Category'}</DialogTitle>
            <DialogDescription>
              {categoryToEdit ? 'Update category details.' : 'Fill in the details for the new category.'}
            </DialogDescription>
          </DialogHeader>

          <form id={formId} onSubmit={(e) => e.preventDefault()} className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">Name*</Label>
              <Input id="name" name="name" value={formState.name} onChange={handleChange} className="bg-background" required disabled={isSubmitting} />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" value={formState.description || ''} onChange={handleChange} className="bg-background" disabled={isSubmitting} />
            </div>
            
            <div className="space-y-2">
                <Label htmlFor="heroImage">Hero Image URL</Label>
                <div className="flex items-center gap-2">
                    <Input
                        id="heroImage"
                        name="heroImage"
                        type="text"
                        value={formState.heroImage || ''}
                        onChange={handleChange}
                        className="bg-background"
                        placeholder="/media/image-name.jpg or full URL"
                        disabled={isSubmitting}
                    />
                    <Button type="button" variant="outline" onClick={() => setIsMediaLibraryOpen(true)} disabled={isSubmitting}>
                        Choose...
                    </Button>
                </div>
                {formState.heroImage && (
                    <div className="mt-2 border rounded-md p-2 w-24 h-24 relative">
                        <Image
                            src={formState.heroImage}
                            alt="Hero Image Preview"
                            fill
                            sizes="(max-width: 768px) 25vw, 20vw"
                            className="object-cover rounded-md"
                        />
                    </div>
                )}
                 <p className="text-xs text-muted-foreground mt-2">Add new images via the Media page, then select from the library.</p>
            </div>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
             <Button type="button" variant="secondary" onClick={() => handleSubmit('draft')} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {categoryToEdit?.status === 'published' ? 'Move to Draft' : 'Save Draft'}
            </Button>
            <Button type="button" onClick={() => handleSubmit('published')} className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Publishing...' : 'Publish'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <MediaLibraryDialog
        isOpen={isMediaLibraryOpen}
        onClose={() => setIsMediaLibraryOpen(false)}
        onSelect={handleSelectFromLibrary}
      />
    </>
  );
}

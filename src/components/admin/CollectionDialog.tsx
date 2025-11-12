
'use client';

import type { Collection, CollectionDataInput } from '@/types';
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
import { SimpleSwitch } from '../ui/simple-switch';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { MediaLibraryDialog } from '@/components/admin/MediaGalleryManager';

interface CollectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  collectionToEdit?: Collection | null;
  onSave: (collectionData: CollectionDataInput, id?: string) => Promise<void>;
  isSubmitting?: boolean;
}

const initialFormState: CollectionDataInput = {
  name: '',
  description: '',
  heroImage: '',
  isFeatured: false,
  status: 'draft',
};

export function CollectionDialog({ isOpen, onClose, collectionToEdit, onSave, isSubmitting }: CollectionDialogProps) {
  const [formState, setFormState] = useState<CollectionDataInput>(initialFormState);
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      if (collectionToEdit) {
        setFormState({
          name: collectionToEdit.name,
          description: collectionToEdit.description || '',
          heroImage: collectionToEdit.heroImage || '',
          isFeatured: collectionToEdit.isFeatured || false,
          status: collectionToEdit.status || 'draft',
        });
      } else {
        setFormState(initialFormState);
      }
    }
  }, [collectionToEdit, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };
  
  const handleSwitchChange = (checked: boolean) => {
    setFormState(prev => ({ ...prev, isFeatured: checked }));
  };
  
  const handleSelectFromLibrary = (path: string) => {
    setFormState(prev => ({ ...prev, heroImage: path }));
    setIsMediaLibraryOpen(false);
  };
  
  const handleSubmit = async (status: 'draft' | 'published') => {
    if (!formState.name.trim()) {
      toast({ title: "Validation Error", description: "Collection name is required to save a draft or publish.", variant: "destructive" });
      return;
    }
    await onSave({ ...formState, status }, collectionToEdit?.id);
  };

  const formId = "collection-dialog-form";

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
            <DialogTitle className="font-headline text-primary">{collectionToEdit ? 'Edit Collection' : 'Add New Collection'}</DialogTitle>
            <DialogDescription>
              {collectionToEdit ? 'Update collection details.' : 'Fill in the details for the new collection.'}
            </DialogDescription>
          </DialogHeader>

          <form id={formId} onSubmit={(e) => e.preventDefault()} className="space-y-4 py-4">
            <div>
              <Label htmlFor="name">Name*</Label>
              <Input id="name" name="name" value={formState.name} onChange={handleChange} className="bg-background" required disabled={isSubmitting} />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" value={formState.description} onChange={handleChange} className="bg-background" disabled={isSubmitting} />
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

            <div className="flex items-center space-x-2">
              <SimpleSwitch id="isFeatured" checked={formState.isFeatured} onCheckedChange={handleSwitchChange} disabled={isSubmitting} />
              <Label htmlFor="isFeatured">Feature on Homepage</Label>
            </div>
          </form>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="button" variant="secondary" onClick={() => handleSubmit('draft')} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {collectionToEdit?.status === 'published' ? 'Move to Draft' : 'Save Draft'}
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

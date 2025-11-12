
'use client';

import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import { ClipboardCopy, Check, Trash2, UploadCloud, Loader2, Image as ImageIcon, Edit, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SimpleAccordion, SimpleAccordionContent, SimpleAccordionItem, SimpleAccordionTrigger } from '../ui/simple-accordion';
import { Label } from '@/components/ui/label';
import { ImageEditorDialog } from './ImageEditorDialog';
import { Checkbox } from '@/components/ui/checkbox';

interface MediaItemDetails {
  path: string;
  width: number;
  height: number;
  size: number; // in bytes
}

export function MediaGalleryManager() {
  const { toast } = useToast();
  
  const [mediaItems, setMediaItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState<MediaItemDetails | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  
  const [selectedForBatch, setSelectedForBatch] = useState<string[]>([]);
  const [isBatchDeleteConfirmOpen, setIsBatchDeleteConfirmOpen] = useState(false);
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
        const token = localStorage.getItem('bjclothing_auth_token');
        const csrfToken = localStorage.getItem('bjclothing_csrf_token');
        
        if (!token) {
          toast({ 
            title: 'Authentication Required', 
            description: 'Please log out and log back in to refresh your session.', 
            variant: 'destructive',
            duration: 5000,
          });
          return;
        }
        
        const headers: HeadersInit = {
          'Cache-Control': 'no-cache',
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        // Note: GET requests typically don't require CSRF, but including it won't hurt
        if (csrfToken) {
          headers['X-CSRF-Token'] = csrfToken;
        }
        
        const cacheBuster = `?t=${new Date().getTime()}`;
        const response = await fetch(`/api/media${cacheBuster}`, {
          cache: 'no-store',
          headers,
        });
        
        if (!response.ok) {
          const errorText = await response.text();
          let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
          try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error || errorMessage;
          } catch {
            errorMessage = errorText || errorMessage;
          }
          throw new Error(errorMessage);
        }
        
        const data = await response.json();
        if (data.success) {
            setMediaItems(data.files);
        } else {
            toast({ title: 'Error fetching media', description: data.error || 'Unknown error', variant: 'destructive' });
        }
    } catch (error) {
        console.error('Error fetching media:', error);
        toast({ 
          title: 'Error', 
          description: (error as Error).message || 'Could not connect to the media API.', 
          variant: 'destructive' 
        });
    } finally {
        setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const handleImageSelect = async (path: string) => {
    // Fetch image details to get dimensions and size
    try {
      const imageUrl = `${path}?t=${new Date().getTime()}`; // Cache-busting for details fetch
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const img = document.createElement('img');
      img.src = URL.createObjectURL(blob);
      img.onload = () => {
        setSelectedImage({
          path: path, // Store the clean path
          width: img.naturalWidth,
          height: img.naturalHeight,
          size: blob.size,
        });
        setIsSheetOpen(true);
        URL.revokeObjectURL(img.src);
      };
    } catch (e) {
      toast({title: "Could not load image details", variant: "destructive"});
      setSelectedImage({ path, width: 0, height: 0, size: 0 }); // Fallback
      setIsSheetOpen(true);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
    }

    try {
        const token = localStorage.getItem('bjclothing_auth_token');
        const csrfToken = localStorage.getItem('bjclothing_csrf_token');
        
        const headers: HeadersInit = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        if (csrfToken) {
          headers['X-CSRF-Token'] = csrfToken;
        }
        
        const response = await fetch('/api/media', {
            method: 'POST',
            headers,
            body: formData,
        });
        const result = await response.json();

        if (response.ok) {
            const successCount = result.results.filter((r: any) => r.success).length;
            const failureCount = result.results.length - successCount;

            if (successCount > 0) {
              toast({ title: 'Upload Complete', description: `${successCount} file(s) uploaded successfully.` });
            }
            if (failureCount > 0) {
              toast({ title: 'Upload Failed', description: `${failureCount} file(s) failed to upload.`, variant: 'destructive'});
            }
            await fetchMedia(); 
        } else {
            throw new Error(result.error || 'Failed to upload files.');
        }
    } catch (error: any) {
        toast({ title: 'Upload Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsUploading(false);
        event.target.value = '';
    }
  };

  const handleDelete = async (path: string) => {
    const filename = path.split('/').pop();
    if (!filename) {
        toast({ title: 'Error', description: 'Could not determine filename from path.', variant: 'destructive' });
        return;
    }

    setIsDeleting(path);
    try {
        // Optimistically remove from UI
        setMediaItems(prev => prev.filter(item => item !== path));
        
        const token = localStorage.getItem('bjclothing_auth_token');
        const csrfToken = localStorage.getItem('bjclothing_csrf_token');
        
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        if (csrfToken) {
          headers['X-CSRF-Token'] = csrfToken;
        }
        
        const response = await fetch('/api/media', {
            method: 'DELETE',
            headers,
            body: JSON.stringify({ filename }),
        });
        const result = await response.json();
        if (response.ok && result.success) {
            toast({ title: 'Delete Successful', description: `"${filename}" has been deleted.` });
            if (selectedImage?.path === path) {
              setIsSheetOpen(false);
              setSelectedImage(null);
            }
            // Refresh to ensure we have the latest state from the server
            await fetchMedia();
        } else {
            // Restore item if deletion failed
            setMediaItems(prev => [...prev, path].sort());
            throw new Error(result.error || 'Failed to delete file.');
        }
    } catch (error: any) {
        // Restore item if deletion failed
        setMediaItems(prev => {
            if (!prev.includes(path)) {
                return [...prev, path].sort();
            }
            return prev;
        });
        toast({ title: 'Delete Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsDeleting(null);
        setItemToDelete(null);
    }
  };
  
  const copyToClipboard = (path: string) => {
    navigator.clipboard.writeText(path).then(() => {
      toast({ title: 'Copied!', description: `Path "${path}" copied to clipboard.` });
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 2000);
    });
  };
  
  const onEditorSave = async (updatedPath?: string) => {
    setIsEditorOpen(false);
    await fetchMedia(); // Always refresh the whole gallery
    if (updatedPath) {
      // Re-select the image (new or updated) to refresh its details and preview
      handleImageSelect(updatedPath);
    } else {
      // If original was replaced, re-select it with a cache-buster
      if (selectedImage) {
        handleImageSelect(selectedImage.path);
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleBatchSelect = (path: string, checked: boolean) => {
    setSelectedForBatch(prev => {
      if (checked) {
        return [...prev, path];
      } else {
        return prev.filter(p => p !== path);
      }
    });
  };

  const handleBatchDelete = async () => {
    const token = localStorage.getItem('bjclothing_auth_token');
    const csrfToken = localStorage.getItem('bjclothing_csrf_token');
    setIsBatchDeleting(true);
    const pathsToDelete = [...selectedForBatch];
    const filenames = pathsToDelete.map(path => path.split('/').pop()).filter(Boolean) as string[];

    // Optimistically remove from UI
    setMediaItems(prev => prev.filter(item => !pathsToDelete.includes(item)));

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
    
    const deletePromises = filenames.map(filename =>
      fetch('/api/media', {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ filename }),
      }).then(res => res.json())
    );

    try {
      const results = await Promise.all(deletePromises);
      const failed = results.filter(r => !r.success);
      const successCount = results.length - failed.length;
      
      if (failed.length > 0) {
        // Restore failed items
        const failedPaths = pathsToDelete.filter((_, index) => !results[index].success);
        setMediaItems(prev => [...prev, ...failedPaths].sort());
        toast({ title: 'Partial Failure', description: `${failed.length} of ${filenames.length} files failed to delete.`, variant: 'destructive' });
      } else {
        toast({ title: 'Batch Delete Successful', description: `${successCount} files deleted.` });
      }
      
      // Close detail sheet if selected image was deleted
      if (selectedImage && pathsToDelete.includes(selectedImage.path)) {
        setIsSheetOpen(false);
        setSelectedImage(null);
      }
      
      // Refresh to ensure we have the latest state from the server
      await fetchMedia();
    } catch (error) {
      // Restore all items if batch deletion failed
      setMediaItems(prev => {
        const restored = [...prev, ...pathsToDelete].sort();
        return [...new Set(restored)]; // Remove duplicates
      });
      toast({ title: 'Batch Delete Error', description: 'An unexpected error occurred during batch deletion.', variant: 'destructive' });
    } finally {
        setSelectedForBatch([]);
        setIsBatchDeleting(false);
        setIsBatchDeleteConfirmOpen(false);
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedForBatch(mediaItems);
    } else {
      setSelectedForBatch([]);
    }
  };


  return (
    <div className="space-y-8">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="font-headline text-2xl text-primary">Media Library</CardTitle>
            <CardDescription>
              Manage images in your `/public/media` folder.
            </CardDescription>
          </div>
          <Button asChild variant="default" className="w-full sm:w-auto">
            <label htmlFor="file-upload" className="cursor-pointer">
              {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
              {isUploading ? 'Uploading...' : 'Upload Images'}
              <input id="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" disabled={isUploading} multiple />
            </label>
          </Button>
        </CardHeader>
        <CardContent>
          {selectedForBatch.length > 0 && (
            <div className="bg-muted p-2 rounded-lg mb-4 flex items-center justify-between transition-all animate-in fade-in-50">
               <div className="flex items-center gap-2">
                <Checkbox
                  id="select-all-header"
                  checked={selectedForBatch.length === mediaItems.length && mediaItems.length > 0}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                />
                <Label htmlFor="select-all-header" className="font-semibold text-foreground">
                  {selectedForBatch.length} item{selectedForBatch.length > 1 ? 's' : ''} selected
                </Label>
              </div>
              <Button variant="destructive" size="sm" onClick={() => setIsBatchDeleteConfirmOpen(true)}>
                <Trash2 className="mr-2 h-4 w-4"/>
                Delete Selected
              </Button>
            </div>
          )}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : mediaItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed rounded-lg">
                <ImageIcon className="h-16 w-16 text-muted-foreground/50" />
                <p className="mt-4 text-muted-foreground">Your media library is empty. Upload an image to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
              {mediaItems.map(path => (
                <div key={path} className="group relative">
                  <Checkbox 
                    id={`select-${path}`} 
                    checked={selectedForBatch.includes(path)}
                    onCheckedChange={(checked) => handleBatchSelect(path, !!checked)}
                    className="absolute top-2 left-2 z-10 bg-background/50 data-[state=checked]:bg-primary"
                    aria-label={`Select ${path.split('/').pop()}`}
                  />
                  <button 
                    onClick={() => handleImageSelect(path)}
                    className="w-full h-full group/image relative border rounded-lg overflow-hidden aspect-square focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary shadow-sm hover:shadow-md transition-shadow"
                  >
                    <Image src={`${path}?t=${new Date().getTime()}`} alt={path.split('/').pop() || ''} fill sizes="(max-width: 768px) 25vw, 20vw" className="object-cover" />
                     <div className="absolute inset-x-0 bottom-0 bg-black/70 p-1 text-center opacity-0 group-hover/image:opacity-100 transition-opacity">
                      <p className="text-white text-xs truncate">{path.split('/').pop()}</p>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      
      {/* Simple Modal for Image Details */}
      {isSheetOpen && selectedImage && (
        <>
          {/* Overlay */}
          <div 
            className="fixed inset-0 z-50 bg-black/50" 
            onClick={() => {
              setIsSheetOpen(false);
              setSelectedImage(null);
            }}
          />
          
          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-background border rounded-lg shadow-lg w-full max-w-md max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="p-6 pb-2 border-b relative">
                <h2 className="truncate font-headline text-primary text-lg font-semibold pr-8">
                  {selectedImage.path.split('/').pop()}
                </h2>
                <button 
                  onClick={() => {
                    setIsSheetOpen(false);
                    setSelectedImage(null);
                  }}
                  className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
                >
                  <X className="h-4 w-4" />
                  <span className="sr-only">Close</span>
                </button>
              </div>
              
              {/* Content */}
              <div className="flex-grow overflow-y-auto p-6 pt-4">
                <div className="relative aspect-square w-full bg-muted rounded-lg mb-6">
                  <Image
                    key={`${selectedImage.path}?t=${new Date().getTime()}`}
                    src={`${selectedImage.path}?t=${new Date().getTime()}`}
                    alt="Selected media preview"
                    fill
                    sizes="50vw"
                    className="object-contain"
                  />
                </div>
                <SimpleAccordion type="single" className="w-full" defaultValue="item-1">
                  <SimpleAccordionItem value="item-1">
                    <SimpleAccordionTrigger className="text-lg font-semibold text-primary hover:no-underline">Image Tools</SimpleAccordionTrigger>
                    <SimpleAccordionContent className="space-y-4 pt-2">
                      <Button onClick={() => setIsEditorOpen(true)} className="w-full mb-2">
                        <Edit className="mr-2 h-4 w-4" /> Edit Image
                      </Button>
                      <div>
                        <Label className="text-xs font-semibold text-muted-foreground">File Path</Label>
                        <div className="flex items-center gap-2 mt-1">
                          <input type="text" readOnly value={selectedImage.path} className="text-sm p-2 bg-background border rounded-md w-full truncate" />
                          <Button size="icon" variant="outline" onClick={() => copyToClipboard(selectedImage.path)}>
                            {copiedPath === selectedImage.path ? <Check className="h-4 w-4 text-green-500" /> : <ClipboardCopy className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <p><span className="text-muted-foreground">Dimensions:</span> {selectedImage.width} x {selectedImage.height} px</p>
                        <p><span className="text-muted-foreground">File Size:</span> {formatFileSize(selectedImage.size)}</p>
                      </div>
                      <Alert variant="destructive">
                        <Trash2 className="h-4 w-4" />
                        <AlertTitle>Danger Zone</AlertTitle>
                        <AlertDescription>
                          <Button variant="link" className="p-0 h-auto text-destructive hover:text-destructive/80" onClick={() => setItemToDelete(selectedImage.path)}>
                            Delete this image permanently.
                          </Button>
                        </AlertDescription>
                      </Alert>
                    </SimpleAccordionContent>
                  </SimpleAccordionItem>
                </SimpleAccordion>
              </div>
            </div>
          </div>
        </>
      )}

       {isEditorOpen && selectedImage && (
        <ImageEditorDialog
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          imageSrc={`${selectedImage.path}?t=${new Date().getTime()}`} // Pass cache-busted URL to editor
          onSave={onEditorSave}
        />
      )}


      <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the file <strong className="break-all">{itemToDelete?.split('/').pop()}</strong> from your server. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {if (itemToDelete) handleDelete(itemToDelete)}} disabled={!!isDeleting} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      <AlertDialog open={isBatchDeleteConfirmOpen} onOpenChange={setIsBatchDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Batch Deletion</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete the selected <strong>{selectedForBatch.length}</strong> items? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBatchDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBatchDelete} disabled={isBatchDeleting} className="bg-destructive hover:bg-destructive/90 text-destructive-foreground">
              {isBatchDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete {selectedForBatch.length} items
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function MediaLibraryDialog({ isOpen, onClose, onSelect }: { isOpen: boolean; onClose: () => void; onSelect: (path: string) => void; }) {
  const { toast } = useToast();
  const [mediaItems, setMediaItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('bjclothing_auth_token');
      const csrfToken = localStorage.getItem('bjclothing_csrf_token');
      
      const headers: HeadersInit = {
        'Cache-Control': 'no-cache',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      if (csrfToken) {
        headers['X-CSRF-Token'] = csrfToken;
      }
      
      const cacheBuster = `?t=${new Date().getTime()}`;
      const response = await fetch(`/api/media${cacheBuster}`, {
        cache: 'no-store',
        headers,
      });
      const data = await response.json();
      if (data.success) {
        setMediaItems(data.files);
      } else {
        toast({ title: 'Error fetching media', description: data.error, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Error', description: 'Could not connect to the media API.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    if (isOpen) {
      fetchMedia();
    }
  }, [isOpen, fetchMedia]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append('files', files[i]);
    }

    try {
        const token = localStorage.getItem('bjclothing_auth_token');
        const csrfToken = localStorage.getItem('bjclothing_csrf_token');
        
        const headers: HeadersInit = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        if (csrfToken) {
          headers['X-CSRF-Token'] = csrfToken;
        }
        
        const response = await fetch('/api/media', {
            method: 'POST',
            headers,
            body: formData,
        });
        const result = await response.json();
        
        if (response.ok && result.results.length > 0) {
            const firstSuccess = result.results.find((r: any) => r.success);
            if (firstSuccess) {
                toast({ title: 'Upload Successful', description: `Selected "${firstSuccess.filename}".` });
                onSelect(firstSuccess.path);
                onClose();
            } else {
                toast({ title: 'Upload Failed', description: result.results[0]?.error || 'Could not upload selected file.', variant: 'destructive' });
            }
        } else {
            throw new Error(result.error || 'Failed to upload file.');
        }
    } catch (error: any) {
        toast({ title: 'Upload Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsUploading(false);
        event.target.value = '';
    }
  };

  const handleSelectAndClose = (path: string, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
      // Stop immediate propagation to prevent parent dialog from closing
      e.nativeEvent.stopImmediatePropagation();
    }
    // Update the parent form state first
    onSelect(path);
    // Close the media library dialog after a brief delay
    // This ensures the state update completes before the dialog closes
    // and prevents the parent dialog from closing
    requestAnimationFrame(() => {
      setTimeout(() => {
        onClose();
      }, 10);
    });
  };

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const dialogContent = (
    <>
      {/* Overlay */}
      <div 
        className="fixed inset-0 z-[100] bg-black/50" 
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      />
      
      {/* Modal */}
      <div 
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 pointer-events-none"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      >
        <div 
          className="bg-background border rounded-lg shadow-lg w-full max-w-2xl max-h-[90vh] flex flex-col pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onMouseUp={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-4 border-b flex flex-row items-center justify-between">
            <h2 className="font-headline text-primary text-lg font-semibold">Choose from Media Library</h2>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <label htmlFor="dialog-file-upload" className="cursor-pointer">
                  {isUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UploadCloud className="mr-2 h-4 w-4" />}
                  {isUploading ? 'Uploading...' : 'Upload New'}
                  <input id="dialog-file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/*" disabled={isUploading} multiple />
                </label>
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  onClose();
                }}
                type="button"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          {/* Content */}
          <div className="flex-grow overflow-y-auto p-4">
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
              </div>
            ) : mediaItems.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                {mediaItems.map(path => (
                  <button
                    key={path}
                    type="button"
                    className="group relative border rounded-lg overflow-hidden shadow-sm aspect-square focus:ring-2 focus:ring-ring focus:outline-none"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleSelectAndClose(path, e);
                    }}
                  >
                    <Image src={path} alt={path.split('/').pop() || ''} fill sizes="(max-width: 768px) 25vw, 20vw" className="object-cover transition-transform group-hover:scale-105" />
                    <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2">
                      <p className="text-white text-xs text-center break-all">{path.split('/').pop()}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground p-8">Your media library is empty. Upload images from the main Media page or using the button above.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );

  // Render in a portal to ensure it's outside the ProductForm dialog's DOM tree
  return createPortal(dialogContent, document.body);
}

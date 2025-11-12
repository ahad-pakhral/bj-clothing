
'use client';

import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Crop, RotateCcw, Save, FilePlus, FlipHorizontal, FlipVertical, Square, RectangleHorizontal, RectangleVertical } from 'lucide-react';
import Cropper, { type Area, type Point } from 'react-easy-crop';
import { getCroppedImg } from '@/lib/cropImage';
import { Slider } from '../ui/slider';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { Separator } from '../ui/separator';

interface ImageEditorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  imageSrc: string;
  onSave: (newPath?: string) => void;
}

export function ImageEditorDialog({ isOpen, onClose, imageSrc, onSave }: ImageEditorDialogProps) {
  const { toast } = useToast();
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flip, setFlip] = useState({ horizontal: false, vertical: false });
  const [aspectRatio, setAspectRatio] = useState<number | undefined>(4 / 3);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setFlip({ horizontal: false, vertical: false });
      setAspectRatio(4 / 3);
      setCroppedAreaPixels(null);
    }
  }, [isOpen]);

  const onCropComplete = useCallback((croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleRotate = (direction: 'cw' | 'ccw') => {
    setRotation(prev => {
      const newRotation = direction === 'cw' ? prev + 90 : prev - 90;
      return (newRotation + 360) % 360; 
    });
  };

  const handleFlip = (axis: 'horizontal' | 'vertical') => {
    setFlip(prev => ({...prev, [axis]: !prev[axis]}));
  };

  const handleSave = async (replaceOriginal: boolean) => {
    if (!croppedAreaPixels) {
      toast({ title: 'Error', description: 'Could not get crop area.', variant: 'destructive' });
      return;
    }
    setIsSaving(true);
    try {
      const croppedImageBlob = await getCroppedImg(imageSrc, croppedAreaPixels, rotation, flip);
      if (!croppedImageBlob) throw new Error('Failed to create cropped image.');

      const originalFilenameWithExt = imageSrc.split('/').pop()?.split('?')[0] || 'image.jpg';
      const lastDotIndex = originalFilenameWithExt.lastIndexOf('.');
      
      let originalFilenameBase: string;
      let fileExtension: string;

      if (lastDotIndex > 0) { // Check if a dot exists and is not the first character
        originalFilenameBase = originalFilenameWithExt.substring(0, lastDotIndex);
        fileExtension = originalFilenameWithExt.substring(lastDotIndex + 1);
      } else {
        originalFilenameBase = originalFilenameWithExt;
        fileExtension = 'jpg'; // Default to jpg if no extension is found
      }
      
      // Ensure base filename is not empty, default to a safe name if it is.
      if (!originalFilenameBase.trim()) {
        originalFilenameBase = 'edited-image';
      }

      const filename = replaceOriginal 
        ? originalFilenameWithExt
        : `${originalFilenameBase}-cropped-${Date.now()}.${fileExtension}`;
        
      const formData = new FormData();
      formData.append('file', new File([croppedImageBlob], filename, { type: croppedImageBlob.type }));

      const response = await fetch('/api/media', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to upload cropped image.');
      }
      
      toast({ title: 'Success', description: `Image saved as "${result.filename}".` });
      onSave(result.path);

    } catch (e: any) {
      toast({ title: 'Error Saving Image', description: e.message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isSaving && !open && onClose()}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="font-headline text-primary">Edit Image</DialogTitle>
          <DialogDescription>
            Crop, rotate, and flip your image. Save as a new copy or replace the original.
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex-grow relative bg-muted/50 rounded-md">
           <div
            className="w-full h-full"
            style={{
              transform: `scaleX(${flip.horizontal ? -1 : 1}) scaleY(${flip.vertical ? -1 : 1})`,
              transition: 'transform 0.3s ease',
            }}
          >
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={aspectRatio}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={onCropComplete}
            />
          </div>
        </div>

        <div className="space-y-4 pt-4">
            <div className="flex items-center gap-4">
                <span className="text-sm font-medium w-16">Zoom</span>
                 <Slider
                    value={[zoom]}
                    onValueChange={(val) => setZoom(val[0])}
                    min={1}
                    max={3}
                    step={0.1}
                    className="w-[150px]"
                />
            </div>
            <div className="flex items-center gap-4">
                 <span className="text-sm font-medium w-16">Rotate</span>
                <Button variant="outline" size="sm" onClick={() => handleRotate('ccw')}><RotateCcw className="mr-2 h-4 w-4"/> -90°</Button>
                <Button variant="outline" size="sm" onClick={() => handleRotate('cw')}><RotateCcw className="mr-2 h-4 w-4 scale-x-[-1]"/> +90°</Button>
            </div>
             <div className="flex items-center gap-4">
                 <span className="text-sm font-medium w-16">Flip</span>
                <Button variant="outline" size="sm" onClick={() => handleFlip('horizontal')}><FlipHorizontal className="mr-2 h-4 w-4"/> Horizontal</Button>
                <Button variant="outline" size="sm" onClick={() => handleFlip('vertical')}><FlipVertical className="mr-2 h-4 w-4"/> Vertical</Button>
            </div>
             <div className="flex items-center gap-4">
                 <span className="text-sm font-medium w-16">Aspect</span>
                <ToggleGroup type="single" value={aspectRatio !== undefined ? String(aspectRatio) : "0"} onValueChange={(val) => setAspectRatio(val !== "0" ? Number(val) : undefined)}>
                    <ToggleGroupItem value="1" aria-label="1:1 Ratio"><Square/></ToggleGroupItem>
                    <ToggleGroupItem value={String(4/3)} aria-label="4:3 Ratio"><RectangleVertical/></ToggleGroupItem>
                    <ToggleGroupItem value={String(16/9)} aria-label="16:9 Ratio"><RectangleHorizontal/></ToggleGroupItem>
                    <ToggleGroupItem value="0" aria-label="Free Ratio">Free</ToggleGroupItem>
                </ToggleGroup>
            </div>
        </div>

        <DialogFooter className="border-t pt-4 mt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => handleSave(false)}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FilePlus className="mr-2 h-4 w-4" />}
            Save as New Copy
          </Button>
          <Button
            type="button"
            onClick={() => handleSave(true)}
            disabled={isSaving}
          >
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Replace Original
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

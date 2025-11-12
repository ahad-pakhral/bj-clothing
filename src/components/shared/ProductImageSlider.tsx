
'use client';

import { useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface ProductImageSliderProps {
  images: string[];
  productName: string;
}

export function ProductImageSlider({ images, productName }: ProductImageSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleThumbnailClick = (index: number) => {
    setActiveIndex(index);
  };
  
  const handlePrevClick = () => {
    setActiveIndex((prevIndex) => (prevIndex === 0 ? images.length - 1 : prevIndex - 1));
  };
  
  const handleNextClick = () => {
    setActiveIndex((prevIndex) => (prevIndex === images.length - 1 ? 0 : prevIndex + 1));
  };

  if (!images || images.length === 0) {
    return (
      <div className="aspect-square w-full overflow-hidden rounded-lg shadow-lg border border-border flex items-center justify-center bg-muted">
         <Image
            src={"https://placehold.co/600x600.png"}
            alt="Placeholder image"
            width={600}
            height={600}
            className="object-cover w-full h-full"
            priority
          />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg shadow-lg border border-border">
        {images.map((src, index) => (
            <Image
                key={src + index}
                src={src}
                alt={`${productName} - image ${index + 1}`}
                width={600}
                height={600}
                quality={90}
                className={cn(
                    "object-cover w-full h-full transition-opacity duration-500 ease-in-out absolute inset-0",
                    index === activeIndex ? "opacity-100" : "opacity-0"
                )}
                priority={index === 0}
            />
        ))}
         {images.length > 1 && (
            <>
                <button 
                    onClick={handlePrevClick} 
                    className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-black/40 text-white hover:bg-black/60 rounded-full p-2 transition-colors"
                    aria-label="Previous Image"
                >
                    <ChevronLeft className="h-6 w-6" />
                </button>
                <button 
                    onClick={handleNextClick} 
                    className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-black/40 text-white hover:bg-black/60 rounded-full p-2 transition-colors"
                    aria-label="Next Image"
                >
                    <ChevronRight className="h-6 w-6" />
                </button>
            </>
         )}
      </div>

      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2 md:gap-3">
          {images.map((src, index) => (
            <button
              key={index}
              onClick={() => handleThumbnailClick(index)}
              className={cn(
                "relative aspect-square w-full overflow-hidden rounded-md border-2 transition-all duration-200",
                activeIndex === index ? 'border-primary shadow-md' : 'border-transparent hover:border-primary/50'
              )}
            >
              <Image
                src={src}
                alt={`Thumbnail ${index + 1}`}
                fill
                sizes="(max-width: 768px) 25vw, 20vw"
                quality={90}
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

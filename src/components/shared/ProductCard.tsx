
'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { Product, ProductVariant } from '@/types';
import { Button } from '@/components/ui/button';
import { Heart, ShoppingCart } from 'lucide-react';
import { useCartWishlist } from '@/hooks/use-cart-wishlist';
import { cn } from '@/lib/utils';
import { Badge } from '../ui/badge';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const isDiscounted = product.originalPrice != null && product.originalPrice > product.price;

  return (
    <Link href={`/products/${product.id}`} className="group relative w-full h-full flex flex-col max-w-[185px] xxs:max-w-none mx-auto product-card-premium" aria-label={`View ${product.name}`}>
       <div className="relative aspect-[4/5] xxs:aspect-[3/4] sm:aspect-[4/5] w-full overflow-hidden textured-matte">
            <Image
                src={product.image || 'https://placehold.co/400x500.png'}
                alt={product.name}
                fill
                sizes="(max-width: 360px) 100vw, (max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                quality={90}
                className="object-cover w-full h-full transition-opacity duration-300 ease-out group-hover:opacity-95"
            />
            {isDiscounted && (
                <Badge variant="destructive" className="absolute top-3 left-3 z-10 bg-foreground/90 text-background border-0 text-[10px] font-light px-2 py-0.5">sale</Badge>
            )}
       </div>
      
      <div className="pt-6 xxs:pt-6 sm:pt-8 text-center flex-grow flex flex-col space-y-3">
         <div className="flex-grow">
            <h3 className="text-gallery-product-name text-sm xxs:text-sm sm:text-base leading-relaxed tracking-wide">
                {product.name}
            </h3>
            <div className="flex items-baseline justify-center gap-3 mt-3">
              <p className="text-gallery-price text-xs xxs:text-xs sm:text-sm">PKR {product.price.toLocaleString()}</p>
              {isDiscounted && (
                <p className="text-xs xxs:text-xs sm:text-sm text-muted-foreground/60 line-through font-light">PKR {product.originalPrice?.toLocaleString()}</p>
              )}
            </div>
         </div>
      </div>
    </Link>
  );
}

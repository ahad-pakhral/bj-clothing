
'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import type { Product } from '@/types';
import { useCartWishlist } from '@/hooks/use-cart-wishlist';
import { useToast } from '@/hooks/use-toast';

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
import { Minus, Plus, ShoppingBag } from 'lucide-react';

interface VariantSelectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

export function VariantSelectionDialog({ isOpen, onClose, product }: VariantSelectionDialogProps) {
  const { addToCart } = useCartWishlist();
  const { toast } = useToast();

  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState<number>(1);

  const availableColors = product?.availableColors || [];
  const availableSizes = product?.availableSizes || [];
  
  useEffect(() => {
    if (product) {
        if (availableColors.length === 1 && availableColors[0] !== 'N/A') {
          setSelectedColor(availableColors[0]);
        } else if (availableColors.length === 0) {
          setSelectedColor("N/A");
        } else {
          setSelectedColor(undefined);
        }

        if (availableSizes.length === 1 && availableSizes[0] !== 'N/A') {
          setSelectedSize(availableSizes[0]);
        } else if (availableSizes.length === 0) {
          setSelectedSize("N/A");
        } else {
          setSelectedSize(undefined);
        }
      
        setQuantity(1);
    }
  }, [product, isOpen, availableColors, availableSizes]);

  const currentVariant = product?.variants.find(
    v => v.color === (selectedColor ?? 'N/A') && v.size === (selectedSize ?? 'N/A')
  );
  
  const totalStock = currentVariant?.stock ?? 0;

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= totalStock) {
      setQuantity(newQuantity);
    } else if (newQuantity > totalStock) {
      setQuantity(totalStock);
    }
  };

  const handleAddToCart = () => {
    if (product && currentVariant && totalStock > 0) {
      addToCart(product, currentVariant, quantity);
      onClose();
    } else {
        toast({ title: "Out of Stock", description: "This variant is currently out of stock.", variant: "destructive"});
    }
  };
  
  const isSelectionComplete = 
      (availableColors.length > 0 ? selectedColor !== undefined : true) &&
      (availableSizes.length > 0 ? selectedSize !== undefined : true);

  if (!product) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline text-primary">{product.name}</DialogTitle>
          <DialogDescription>Select your desired options to add to cart.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
            <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 aspect-square rounded-md overflow-hidden border">
                    <Image src={product.image || "https://placehold.co/100x100.png"} alt={product.name} fill className="object-cover" />
                </div>
                <div>
                    <p className="text-lg font-bold text-antique-gold">PKR {product.price.toLocaleString()}</p>
                    <p className="text-sm text-muted-foreground">{isSelectionComplete ? (totalStock > 0 ? `${totalStock} in stock` : 'Out of Stock') : 'Select options to see stock'}</p>
                </div>
            </div>
            
            {availableColors.length > 0 && (
                <div className="space-y-2">
                    <Label className="text-base">Color: <span className="font-semibold">{selectedColor ?? 'Please select'}</span></Label>
                    <div className="flex flex-wrap gap-2">
                    {availableColors.map(color => (
                        <Button
                        key={color}
                        variant={selectedColor === color ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedColor(color)}
                        className={`px-4 py-2 rounded-md ${selectedColor === color ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                        >
                        {color}
                        </Button>
                    ))}
                    </div>
                </div>
            )}
            
            {availableSizes.length > 0 && (
                <div className="space-y-2">
                    <Label className="text-base">Size: <span className="font-semibold">{selectedSize ?? 'Please select'}</span></Label>
                    <div className="flex flex-wrap gap-2">
                    {availableSizes.map(size => (
                        <Button
                        key={size}
                        variant={selectedSize === size ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedSize(size)}
                        className={`px-4 py-2 rounded-md ${selectedSize === size ? 'ring-2 ring-offset-2 ring-primary' : ''}`}
                        >
                        {size}
                        </Button>
                    ))}
                    </div>
                </div>
            )}

            <div className="flex items-center space-x-4">
              <Label className="text-base">Quantity:</Label>
              <div className="flex items-center border border-border rounded-md">
                <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(-1)} disabled={quantity <= 1 || totalStock === 0 || !isSelectionComplete}>
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                    type="number"
                    value={quantity}
                    readOnly
                    className="w-16 h-10 text-center border-0 focus-visible:ring-0 bg-transparent"
                    disabled={totalStock === 0 || !isSelectionComplete}
                />
                <Button variant="ghost" size="icon" onClick={() => handleQuantityChange(1)} disabled={quantity >= totalStock || totalStock === 0 || !isSelectionComplete}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button
            type="button"
            className="bg-primary hover:bg-primary/90"
            onClick={handleAddToCart}
            disabled={!isSelectionComplete || totalStock === 0}
          >
            <ShoppingBag className="mr-2 h-5 w-5" />
            Add to Cart
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

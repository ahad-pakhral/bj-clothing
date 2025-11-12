
'use client';

import type { Product, CartItem, ProductVariant } from '@/types';
import React, { createContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";

interface CartWishlistContextType {
  cartItems: CartItem[];
  wishlistItems: Product[];
  isClient: boolean;
  addToCart: (product: Product, selectedVariant: ProductVariant, quantity?: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartItemQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  getCartTotal: () => number;
  getCartItemCount: () => number;
  addToWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  isProductInWishlist: (productId: string) => boolean;
  getWishlistItemCount: () => number;
}

export const CartWishlistContext = createContext<CartWishlistContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'bjclothing_cart';
const WISHLIST_STORAGE_KEY = 'bjclothing_wishlist';

export function CartWishlistProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
    const storedCart = localStorage.getItem(CART_STORAGE_KEY);
    if (storedCart) {
      setCartItems(JSON.parse(storedCart));
    }
    const storedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (storedWishlist) {
      setWishlistItems(JSON.parse(storedWishlist));
    }
  }, []);

  useEffect(() => {
    if (isClient) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    }
  }, [cartItems, isClient]);

  useEffect(() => {
    if (isClient) {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistItems));
    }
  }, [wishlistItems, isClient]);

  const addToCart = useCallback((product: Product, selectedVariant: ProductVariant, quantity: number = 1) => {
    const variantId = selectedVariant.id ?? `${selectedVariant.color}_${selectedVariant.size}`;
    const cartItemId = `${product.id}_${variantId}`;

    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.cartItemId === cartItemId);
      const stock = selectedVariant.stock;
      const variantName = [selectedVariant.color, selectedVariant.size].filter(s => s !== 'N/A').join(' / ');

      if (stock < quantity && !existingItem) {
        toast({ title: "Out of Stock", description: `Cannot add ${product.name} (${variantName}). Not enough stock.`, variant: "destructive"});
        return prevItems;
      }
      
      if (existingItem) {
        if (existingItem.quantity + quantity > stock) {
          toast({ title: "Stock Limit Reached", description: `Only ${stock - existingItem.quantity} more of this variant can be added.`, variant: "destructive"});
          return prevItems.map(item =>
            item.cartItemId === cartItemId ? { ...item, quantity: stock } : item
          );
        }
        toast({ title: "Item Updated", description: `${product.name} (${variantName}) quantity updated in cart.`});
        return prevItems.map(item =>
          item.cartItemId === cartItemId ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      
      toast({ title: "Item Added", description: `${product.name}${variantName ? ` (${variantName})` : ''} added to cart.`});
      
      return [...prevItems, {
        cartItemId,
        productId: product.id,
        variantId,
        name: product.name,
        variantName,
        image: product.image || '',
        price: product.price,
        quantity,
        stock
      }];
    });
  }, [toast]);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCartItems(prevItems => {
      const itemToRemove = prevItems.find(item => item.cartItemId === cartItemId);
      if (itemToRemove) {
        toast({ title: "Item Removed", description: `${itemToRemove.name}${itemToRemove.variantName ? ` (${itemToRemove.variantName})` : ''} removed from cart.`});
      }
      return prevItems.filter(item => item.cartItemId !== cartItemId);
    });
  }, [toast]);

  const updateCartItemQuantity = useCallback((cartItemId: string, quantity: number) => {
    setCartItems(prevItems => {
      const itemToUpdate = prevItems.find(item => item.cartItemId === cartItemId);
      if (!itemToUpdate) return prevItems;

      if (quantity <= 0) {
        toast({ title: "Item Removed", description: `${itemToUpdate.name} removed from cart.`});
        return prevItems.filter(item => item.cartItemId !== cartItemId);
      }
      if (quantity > itemToUpdate.stock) {
        toast({ title: "Stock Limit Reached", description: `Only ${itemToUpdate.stock} of this variant available.`, variant: "default"});
        return prevItems.map(item =>
            item.cartItemId === cartItemId ? { ...item, quantity: itemToUpdate.stock } : item
        );
      }
      return prevItems.map(item =>
        item.cartItemId === cartItemId ? { ...item, quantity } : item
      );
    });
  }, [toast]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    toast({ title: "Cart Cleared", description: "All items removed from your cart."});
  }, [toast]);

  const getCartTotal = useCallback(() => {
    return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cartItems]);

  const getCartItemCount = useCallback(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const addToWishlist = useCallback((product: Product) => {
    setWishlistItems(prevItems => {
      if (prevItems.find(item => item.id === product.id)) {
        toast({ title: "Already in Wishlist", description: `${product.name} is already in your wishlist.`, variant: "default"});
        return prevItems;
      }
      toast({ title: "Added to Wishlist", description: `${product.name} added to your wishlist.`});
      return [...prevItems, product];
    });
  }, [toast]);

  const removeFromWishlist = useCallback((productId: string) => {
    setWishlistItems(prevItems => {
      const itemToRemove = prevItems.find(item => item.id === productId);
      if (itemToRemove) {
        toast({ title: "Removed from Wishlist", description: `${itemToRemove.name} removed from your wishlist.`});
      }
      return prevItems.filter(item => item.id !== productId);
    });
  }, [toast]);

  const isProductInWishlist = useCallback((productId: string) => {
    return wishlistItems.some(item => item.id === productId);
  }, [wishlistItems]);

  const getWishlistItemCount = useCallback(() => {
    return wishlistItems.length;
  }, [wishlistItems]);

  return (
    <CartWishlistContext.Provider value={{
      cartItems,
      wishlistItems,
      isClient,
      addToCart,
      removeFromCart,
      updateCartItemQuantity,
      clearCart,
      getCartTotal,
      getCartItemCount,
      addToWishlist,
      removeFromWishlist,
      isProductInWishlist,
      getWishlistItemCount,
    }}>
      {children}
    </CartWishlistContext.Provider>
  );
}

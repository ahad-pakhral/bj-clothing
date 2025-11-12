
'use client';

import { useContext } from 'react';
import { CartWishlistContext } from '@/context/CartWishlistContext';

export function useCartWishlist() {
  const context = useContext(CartWishlistContext);
  if (context === undefined) {
    throw new Error('useCartWishlist must be used within a CartWishlistProvider');
  }
  return context;
}


'use client';

import { PageWrapper } from "@/components/layout/PageWrapper";
import { useCartWishlist } from "@/hooks/use-cart-wishlist";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Heart } from "lucide-react";

export default function WishlistPage() {
  const { wishlistItems, addToCart, removeFromWishlist } = useCartWishlist();

  const handleAddAllToCart = () => {
    wishlistItems.forEach(item => {
      // Find the first available variant or create a default one
      const availableVariant = item.variants.find(variant => variant.stock > 0) || item.variants[0];
      if (availableVariant) {
        addToCart(item, availableVariant, 1);
      }
    });
    // Optionally clear wishlist after adding all to cart, or show a toast
    // For now, users can manually remove or keep them.
  };

  return (
    <PageWrapper>
      <div className="container py-4 md:py-8 lg:py-12">
        <header className="mb-8 text-center">
          <h1 className="font-headline text-4xl font-bold text-primary">Your Wishlist</h1>
        </header>

        {wishlistItems.length === 0 ? (
          <Card className="text-center py-12 shadow-lg border-primary/10">
             <CardHeader>
                <Heart className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                <CardTitle className="font-headline text-2xl">Your Wishlist is Empty</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-6">
                Add your favorite items to your wishlist to save them for later.
              </CardDescription>
              <Button asChild size="lg">
                <Link href="/shop">Explore Products</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex justify-end mb-6">
              <Button onClick={handleAddAllToCart} disabled={wishlistItems.every(item => item.variants.reduce((acc, v) => acc + v.stock, 0) === 0)}>
                Add All to Cart
              </Button>
            </div>
            <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
              {wishlistItems.map(product => (
                <div key={product.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
                    <ProductCard product={product} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </PageWrapper>
  );
}

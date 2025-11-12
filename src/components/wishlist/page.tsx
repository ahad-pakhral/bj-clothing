
'use client';

import { PageWrapper } from "@/components/layout/PageWrapper";
import { useCartWishlist } from "@/hooks/use-cart-wishlist";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function WishlistPage() {
  const { wishlistItems, addToCart } = useCartWishlist();
  const { toast } = useToast();

  const handleAddAllToCart = () => {
    let itemsAdded = 0;
    wishlistItems.forEach(item => {
      // For simplicity, this adds the first available variant.
      // A more complex implementation could open a variant selection dialog for each.
      const firstAvailableVariant = item.variants.find(v => v.stock > 0);
      if (firstAvailableVariant) {
        addToCart(item, firstAvailableVariant, 1);
        itemsAdded++;
      }
    });

    if (itemsAdded > 0) {
      toast({ title: "Items Added", description: `${itemsAdded} item(s) moved to your cart.` });
    } else {
      toast({ title: "No Items Added", description: "All items in your wishlist are currently out of stock.", variant: "default" });
    }
  };

  return (
    <PageWrapper>
      <div className="container py-8 md:py-12">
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
              <Button onClick={handleAddAllToCart} disabled={wishlistItems.every(item => item.variants.every(v => v.stock === 0))}>
                Add All to Cart
              </Button>
            </div>
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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

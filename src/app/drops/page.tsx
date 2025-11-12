'use client';

import { useEffect, useState } from 'react';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { ProductCard } from "@/components/shared/ProductCard";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from '@/components/ui/skeleton';
import Link from "next/link";
import type { Drop, Product, PageContent } from '@/types';
import { getDrops } from '@/services/dropService';
import { getProducts } from '@/services/productService';
import { getPageContent } from '@/services/homepageConfigService';
import { Loader2 } from 'lucide-react';

interface DropWithProducts extends Drop {
  products: Product[];
  loadingProducts: boolean;
}

export default function DropsPage() {
  const [dropsWithProducts, setDropsWithProducts] = useState<DropWithProducts[]>([]);
  const [loadingDrops, setLoadingDrops] = useState(true);
  const [lastDropDoc, setLastDropDoc] = useState<any>(null);
  const [hasMoreDrops, setHasMoreDrops] = useState(true);
  const [pageContent, setPageContent] = useState<PageContent | null>(null);

  useEffect(() => {
    const fetchContent = async () => {
        try {
            const content = await getPageContent();
            setPageContent(content);
        } catch (e) {
            console.error("Failed to load page content", e);
        }
    };
    fetchContent();
  }, []);

  const fetchDrops = async (loadMore = false) => {
    if (!hasMoreDrops && loadMore) return;
    setLoadingDrops(true);
    try {
      const { drops: fetchedDrops, nextLastVisible } = await getDrops(loadMore ? lastDropDoc : null, 5, true); // Fetch 5 published drops
      
      const dropsWithProductState = fetchedDrops.map(drop => ({
        ...drop,
        products: [],
        loadingProducts: true,
      }));

      setDropsWithProducts(prev => loadMore ? [...prev, ...dropsWithProductState] : dropsWithProductState);
      setLastDropDoc(nextLastVisible);
      setHasMoreDrops(!!nextLastVisible);

      // Fetch products for these newly loaded drops
      dropsWithProductState.forEach(drop => fetchProductsForDrop(drop.id));

    } catch (error) {
      console.error("Error fetching drops:", error);
      if (!loadMore) setDropsWithProducts([]);
      setHasMoreDrops(false);
    } finally {
      setLoadingDrops(false);
    }
  };

  const fetchProductsForDrop = async (dropId: string) => {
    try {
      const { products } = await getProducts(1, 2, { dropIds: [dropId] }, true); // Fetch 2 published products per drop
      setDropsWithProducts(prev => 
        prev.map(drop => 
          drop.id === dropId ? { ...drop, products, loadingProducts: false } : drop
        )
      );
    } catch (error) {
      console.error(`Error fetching products for drop ${dropId}:`, error);
      setDropsWithProducts(prev => 
        prev.map(drop => 
          drop.id === dropId ? { ...drop, loadingProducts: false, products: [] } : drop
        )
      );
    }
  };

  useEffect(() => {
    fetchDrops();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderDropSkeleton = (index: number) => (
    <Card key={`drop-skeleton-${index}`} className="overflow-hidden shadow-xl border-primary/20">
      <div className="md:flex">
        <div className="md:w-1/3 relative min-h-[250px] md:min-h-0">
          <Skeleton className="w-full h-full" />
        </div>
        <div className="md:w-2/3">
          <CardHeader>
            <Skeleton className="h-8 w-3/4 mb-2" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-5/6 mb-6" />
            <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-4 lg:gap-6 mb-6">
              {[...Array(2)].map((_, i) => (
                <div key={`product-skeleton-${index}-${i}`} className="flex flex-col space-y-3">
                  <Skeleton className="h-[150px] w-full rounded-xl" />
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-4 w-2/5" />
                </div>
              ))}
            </div>
            <Skeleton className="h-10 w-1/3" />
          </CardContent>
        </div>
      </div>
    </Card>
  );

  return (
    <PageWrapper>
      <div className="container py-4 md:py-8">
        <header className="mb-12 text-center">
          <h1 className="font-headline text-4xl font-bold text-primary">{pageContent?.drops_title || 'Our Drops'}</h1>
          <p className="text-lg text-muted-foreground mt-2">
            {pageContent?.drops_subtitle || 'Discover our latest product drops and limited editions.'}
          </p>
        </header>

        {loadingDrops && dropsWithProducts.length === 0 && (
          <div className="space-y-16">
            {[...Array(3)].map((_, i) => renderDropSkeleton(i))}
          </div>
        )}

        {!loadingDrops && dropsWithProducts.length === 0 && (
          <Card className="text-center py-12">
            <CardHeader>
              <CardTitle className="font-headline text-2xl">No Drops Found</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                We are currently preparing new drops. Please check back soon!
              </CardDescription>
              <Button asChild className="mt-6">
                <Link href="/shop">Explore All Products</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {dropsWithProducts.map((drop) => (
          <section key={drop.id} id={drop.id.split(" ").join("-").toLowerCase()} className="mb-16">
            <Card className="overflow-hidden shadow-xl border-primary/20">
              <div className="md:flex">
                <div className="md:w-1/3 relative min-h-[250px] md:min-h-0">
                  {drop.heroImage ? (
                    <Image
                      src={drop.heroImage}
                      alt={drop.name}
                      layout="fill"
                      objectFit="cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted flex items-center justify-center">
                      <Loader2 className="h-12 w-12 text-muted-foreground animate-spin" />
                    </div>
                  )}
                </div>
                <div className="md:w-2/3">
                  <CardHeader>
                    <CardTitle className="font-headline text-3xl text-primary">{drop.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-6">{drop.description}</p>
                    {drop.loadingProducts ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                         {[...Array(2)].map((_, i) => (
                            <div key={`loading-product-${drop.id}-${i}`} className="flex flex-col space-y-3">
                              <Skeleton className="h-[150px] w-full rounded-xl" />
                              <Skeleton className="h-4 w-4/5" />
                              <Skeleton className="h-4 w-2/5" />
                            </div>
                          ))}
                      </div>
                    ) : drop.products.length > 0 ? (
                      <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-4 lg:gap-6 mb-6">
                        {drop.products.map(product => (
                          <div key={product.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
                            <ProductCard product={product} />
                           </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground mb-6">No products in this drop currently.</p>
                    )}
                    <Button asChild variant="secondary">
                      <Link href={`/drops/${drop.id}`}>View Full Drop</Link>
                    </Button>
                  </CardContent>
                </div>
              </div>
            </Card>
          </section>
        ))}
        
        {hasMoreDrops && !loadingDrops && dropsWithProducts.length > 0 && (
          <div className="text-center mt-12">
            <Button onClick={() => fetchDrops(true)} variant="outline" disabled={loadingDrops}>
              {loadingDrops ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Load More Drops
            </Button>
          </div>
        )}

      </div>
    </PageWrapper>
  );
}



'use client';

import { useEffect, useState } from 'react';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { ProductCard } from "@/components/shared/ProductCard";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from '@/components/ui/skeleton';
import Link from "next/link";
import type { Collection, Product, PageContent } from '@/types';
import { getCollections } from '@/services/collectionService';
import { getProducts } from '@/services/productService';
import { getPageContent } from '@/services/homepageConfigService';
import { Loader2 } from 'lucide-react';

interface CollectionWithProducts extends Collection {
  products: Product[];
  loadingProducts: boolean;
}

export default function CollectionsPage() {
  const [collectionsWithProducts, setCollectionsWithProducts] = useState<CollectionWithProducts[]>([]);
  const [loadingCollections, setLoadingCollections] = useState(true);
  const [lastCollectionDoc, setLastCollectionDoc] = useState<any>(null);
  const [hasMoreCollections, setHasMoreCollections] = useState(true);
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

  const fetchCollections = async (loadMore = false) => {
    if (!hasMoreCollections && loadMore) return;
    setLoadingCollections(true);
    try {
      const { collections: fetchedCollections, nextLastVisible } = await getCollections(loadMore ? lastCollectionDoc : null, 5, true); // Fetch 5 published collections
      
      const collectionsWithProductState = fetchedCollections.map(col => ({
        ...col,
        products: [],
        loadingProducts: true,
      }));

      setCollectionsWithProducts(prev => loadMore ? [...prev, ...collectionsWithProductState] : collectionsWithProductState);
      setLastCollectionDoc(nextLastVisible);
      setHasMoreCollections(!!nextLastVisible);

      // Fetch products for these newly loaded collections
      collectionsWithProductState.forEach(col => fetchProductsForCollection(col.id));

    } catch (error) {
      console.error("Error fetching collections:", error);
      if (!loadMore) setCollectionsWithProducts([]);
      setHasMoreCollections(false);
    } finally {
      setLoadingCollections(false);
    }
  };

  const fetchProductsForCollection = async (collectionId: string) => {
    try {
      const { products } = await getProducts(1, 2, { collectionIds: [collectionId] }, true); // Fetch 2 published products per collection
      setCollectionsWithProducts(prev => 
        prev.map(col => 
          col.id === collectionId ? { ...col, products, loadingProducts: false } : col
        )
      );
    } catch (error) {
      console.error(`Error fetching products for collection ${collectionId}:`, error);
      setCollectionsWithProducts(prev => 
        prev.map(col => 
          col.id === collectionId ? { ...col, loadingProducts: false, products: [] } : col
        )
      );
    }
  };

  useEffect(() => {
    fetchCollections();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderCollectionSkeleton = (index: number) => (
    <Card key={`collection-skeleton-${index}`} className="overflow-hidden shadow-xl border-primary/20">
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
          <h1 className="font-headline text-4xl font-bold text-primary">{pageContent?.collections_title || 'Our Collections'}</h1>
          <p className="text-lg text-muted-foreground mt-2">
            {pageContent?.collections_subtitle || 'Explore specially curated selections for every significant occasion.'}
          </p>
        </header>

        {loadingCollections && collectionsWithProducts.length === 0 && (
          <div className="space-y-16">
            {[...Array(3)].map((_, i) => renderCollectionSkeleton(i))}
          </div>
        )}

        {!loadingCollections && collectionsWithProducts.length === 0 && (
          <Card className="text-center py-12">
            <CardHeader>
              <CardTitle className="font-headline text-2xl">No Collections Found</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                We are currently curating our collections. Please check back soon!
              </CardDescription>
              <Button asChild className="mt-6">
                <Link href="/shop">Explore All Products</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {collectionsWithProducts.map((collection) => (
          <section key={collection.id} id={collection.id.split(" ").join("-").toLowerCase()} className="mb-16">
            <Card className="overflow-hidden shadow-xl border-primary/20">
              <div className="md:flex">
                <div className="md:w-1/3 relative min-h-[250px] md:min-h-0">
                  {collection.heroImage ? (
                    <Image
                      src={collection.heroImage}
                      alt={collection.name}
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
                    <CardTitle className="font-headline text-3xl text-primary">{collection.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-6">{collection.description}</p>
                    {collection.loadingProducts ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                         {[...Array(2)].map((_, i) => (
                            <div key={`loading-product-${collection.id}-${i}`} className="flex flex-col space-y-3">
                              <Skeleton className="h-[150px] w-full rounded-xl" />
                              <Skeleton className="h-4 w-4/5" />
                              <Skeleton className="h-4 w-2/5" />
                            </div>
                          ))}
                      </div>
                    ) : collection.products.length > 0 ? (
                      <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-4 lg:gap-6 mb-6">
                        {collection.products.map(product => (
                          <div key={product.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
                            <ProductCard product={product} />
                           </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground mb-6">No products featured in this collection currently.</p>
                    )}
                    <Button asChild variant="secondary">
                      <Link href={`/collections/${collection.id}`}>View Full Collection</Link>
                    </Button>
                  </CardContent>
                </div>
              </div>
            </Card>
          </section>
        ))}
        
        {hasMoreCollections && !loadingCollections && collectionsWithProducts.length > 0 && (
          <div className="text-center mt-12">
            <Button onClick={() => fetchCollections(true)} variant="outline" disabled={loadingCollections}>
              {loadingCollections ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Load More Collections
            </Button>
          </div>
        )}

      </div>
    </PageWrapper>
  );
}

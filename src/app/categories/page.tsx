'use client';

import { useEffect, useState } from 'react';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { ProductCard } from "@/components/shared/ProductCard";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from '@/components/ui/skeleton';
import Link from "next/link";
import type { Category, Product, PageContent } from '@/types';
import { getCategories } from '@/services/categoryService';
import { getProducts } from '@/services/productService';
import { getPageContent } from '@/services/homepageConfigService';
import { Loader2 } from 'lucide-react';

interface CategoryWithProducts extends Category {
  products: Product[];
  loadingProducts: boolean;
}

export default function CategoriesPage() {
  const [categoriesWithProducts, setCategoriesWithProducts] = useState<CategoryWithProducts[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [lastCategoryDoc, setLastCategoryDoc] = useState<any>(null);
  const [hasMoreCategories, setHasMoreCategories] = useState(true);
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

  const fetchCategories = async (loadMore = false) => {
    if (!hasMoreCategories && loadMore) return;
    setLoadingCategories(true);
    try {
      const { categories: fetchedCategories, nextLastVisible } = await getCategories(loadMore ? lastCategoryDoc : null, 5, false); // Fetch 5 categories
      
      const categoriesWithProductState = fetchedCategories.map(cat => ({
        ...cat,
        products: [],
        loadingProducts: true,
      }));

      setCategoriesWithProducts(prev => loadMore ? [...prev, ...categoriesWithProductState] : categoriesWithProductState);
      setLastCategoryDoc(nextLastVisible);
      setHasMoreCategories(!!nextLastVisible);

      // Fetch products for these newly loaded categories
      categoriesWithProductState.forEach(cat => fetchProductsForCategory(cat.id));

    } catch (error) {
      console.error("Error fetching categories:", error);
      if (!loadMore) setCategoriesWithProducts([]);
      setHasMoreCategories(false);
    } finally {
      setLoadingCategories(false);
    }
  };

  const fetchProductsForCategory = async (categoryId: string) => {
    try {
      const { products } = await getProducts(1, 2, { categoryIds: [categoryId] }, true); // Fetch 2 published products per category
      setCategoriesWithProducts(prev => 
        prev.map(cat => 
          cat.id === categoryId ? { ...cat, products, loadingProducts: false } : cat
        )
      );
    } catch (error) {
      console.error(`Error fetching products for category ${categoryId}:`, error);
      setCategoriesWithProducts(prev => 
        prev.map(cat => 
          cat.id === categoryId ? { ...cat, loadingProducts: false, products: [] } : cat
        )
      );
    }
  };

  useEffect(() => {
    fetchCategories();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderCategorySkeleton = (index: number) => (
    <Card key={`category-skeleton-${index}`} className="overflow-hidden shadow-xl border-primary/20">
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
          <h1 className="font-headline text-4xl font-bold text-primary">{pageContent?.categories_title || 'Our Categories'}</h1>
          <p className="text-lg text-muted-foreground mt-2">
            {pageContent?.categories_subtitle || 'Browse our wide range of product categories.'}
          </p>
        </header>

        {loadingCategories && categoriesWithProducts.length === 0 && (
          <div className="space-y-16">
            {[...Array(3)].map((_, i) => renderCategorySkeleton(i))}
          </div>
        )}

        {!loadingCategories && categoriesWithProducts.length === 0 && (
          <Card className="text-center py-12">
            <CardHeader>
              <CardTitle className="font-headline text-2xl">No Categories Found</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                We are currently organizing our categories. Please check back soon!
              </CardDescription>
              <Button asChild className="mt-6">
                <Link href="/shop">Explore All Products</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {categoriesWithProducts.map((category) => (
          <section key={category.id} id={category.id.split(" ").join("-").toLowerCase()} className="mb-16">
            <Card className="overflow-hidden shadow-xl border-primary/20">
              <div className="md:flex">
                <div className="md:w-1/3 relative min-h-[250px] md:min-h-0">
                  {category.heroImage ? (
                    <Image
                      src={category.heroImage}
                      alt={category.name}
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
                    <CardTitle className="font-headline text-3xl text-primary">{category.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground mb-6">{category.description}</p>
                    {category.loadingProducts ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                         {[...Array(2)].map((_, i) => (
                            <div key={`loading-product-${category.id}-${i}`} className="flex flex-col space-y-3">
                              <Skeleton className="h-[150px] w-full rounded-xl" />
                              <Skeleton className="h-4 w-4/5" />
                              <Skeleton className="h-4 w-2/5" />
                            </div>
                          ))}
                      </div>
                    ) : category.products.length > 0 ? (
                      <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 gap-2 sm:gap-4 lg:gap-6 mb-6">
                        {category.products.map(product => (
                          <div key={product.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
                            <ProductCard product={product} />
                           </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted-foreground mb-6">No products in this category currently.</p>
                    )}
                    <Button asChild variant="secondary">
                      <Link href={`/categories/${category.id}`}>View Full Category</Link>
                    </Button>
                  </CardContent>
                </div>
              </div>
            </Card>
          </section>
        ))}
        
        {hasMoreCategories && !loadingCategories && categoriesWithProducts.length > 0 && (
          <div className="text-center mt-12">
            <Button onClick={() => fetchCategories(true)} variant="outline" disabled={loadingCategories}>
              {loadingCategories ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Load More Categories
            </Button>
          </div>
        )}

      </div>
    </PageWrapper>
  );
}


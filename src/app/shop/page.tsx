
'use client';

import { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { ProductCard } from "@/components/shared/ProductCard";
import { FilterSidebar } from "@/components/shared/FilterSidebar";
import { Button } from "@/components/ui/button";
import { ListFilter, Loader2 } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Skeleton } from '@/components/ui/skeleton';
import type { Product, ShopFilters, PageContent, ProductSortOption } from '@/types';
import { getProducts } from '@/services/productService';
import { useToast } from '@/hooks/use-toast';
import { getPageContent } from '@/services/homepageConfigService';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const sortOptions: { value: ProductSortOption, label: string }[] = [
    { value: 'createdAt-desc', label: 'Newest Arrivals' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'name-asc', label: 'Name: A to Z' },
    { value: 'name-desc', label: 'Name: Z to A' },
];

function ShopPageContent() {
  const { toast } = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [pageContent, setPageContent] = useState<PageContent | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isApplyingFilters, setIsApplyingFilters] = useState(true); 

  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [currentSort, setCurrentSort] = useState<ProductSortOption>('createdAt-desc');

  useEffect(() => {
    // Initialize sort from URL or default
    const sortParam = searchParams.get('sort') as ProductSortOption;
    if (sortParam && sortOptions.some(o => o.value === sortParam)) {
        setCurrentSort(sortParam);
    }
  }, [searchParams]);

  const loadProducts = useCallback(async (page = 1) => {
    setIsApplyingFilters(page === 1);
    setIsLoading(true);
    if (page === 1) {
        setProducts([]);
    }
    setError(null);
    
    try {
      const filters: ShopFilters = {
        searchTerm: searchParams.get('q') || undefined,
        categoryIds: searchParams.getAll('category') || undefined,
        collectionIds: searchParams.getAll('collection') || undefined,
        dropIds: searchParams.getAll('drop') || undefined,
        minPrice: searchParams.get('minPrice') ? parseInt(searchParams.get('minPrice')!, 10) : undefined,
        maxPrice: searchParams.get('maxPrice') ? parseInt(searchParams.get('maxPrice')!, 10) : undefined,
        sizes: searchParams.getAll('size') || undefined,
        colors: searchParams.getAll('color') || undefined,
        materials: searchParams.getAll('material') || undefined,
        occasions: searchParams.getAll('occasion') || undefined,
        sort: searchParams.get('sort') as ProductSortOption || 'createdAt-desc',
      };

      const { products: fetchedProducts, totalPages } = await getProducts(page, 12, filters, true);
      
      setProducts(prev => page === 1 ? fetchedProducts : [...prev, ...fetchedProducts]);
      setPagination({ page, totalPages });

    } catch (err) {
      console.error("Error fetching products for shop:", err);
      const errorMessage = (err as Error).message || 'Failed to fetch products.';
      setError(errorMessage);
      toast({ 
        title: "Error Loading Products", 
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setIsApplyingFilters(false);
    }
  }, [searchParams, toast]);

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

  useEffect(() => {
    loadProducts(1);
  }, [loadProducts]);
  
  const handleSortChange = (value: ProductSortOption) => {
    setCurrentSort(value);
    const params = new URLSearchParams(searchParams.toString());
    params.set('sort', value);
    router.push(`${pathname}?${params.toString()}`);
  };

  const renderProductGrid = () => {
    if (isApplyingFilters) { 
      return (
        <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
          {[...Array(8)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      );
    }

    if (error && products.length === 0) { 
      return <p className="text-center text-destructive col-span-full py-10">{error}</p>;
    }
    
    if (!isLoading && products.length === 0 && !error) {
        return <p className="text-center text-muted-foreground col-span-full py-10">No products found matching your criteria. Try adjusting your filters.</p>;
    }

    return (
       <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
        {products.map((product) => (
          <div key={product.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    );
  };

  return (
    <PageWrapper>
      <div className="container py-4 md:py-8">
        <header className="mb-4 md:mb-8 text-center">
          <h1 className="font-headline text-4xl font-bold text-primary">{pageContent?.shop_title || 'Shop'}</h1>
          <p className="text-lg text-muted-foreground mt-2">{pageContent?.shop_subtitle || 'Discover our curated collection of exquisite jewelry and gemstones.'}</p>
        </header>

        <div className="flex flex-col md:flex-row gap-8">
          <div className="md:hidden mb-4 flex flex-col gap-4">
             <Drawer>
              <DrawerTrigger asChild>
                <Button variant="outline" className="w-full">
                  <ListFilter className="mr-2 h-4 w-4" /> Filters
                </Button>
              </DrawerTrigger>
              <DrawerContent className="p-4 bg-background max-h-[80vh] overflow-y-auto">
                <DrawerHeader>
                  <DrawerTitle className="font-headline text-primary">Filter Products</DrawerTitle>
                </DrawerHeader>
                <FilterSidebar />
              </DrawerContent>
            </Drawer>
          </div>

          <div className="hidden md:block">
            <FilterSidebar />
          </div>

          <div className="flex-1">
            <div className="flex justify-between items-center mb-6">
                <p className="text-sm text-muted-foreground">
                    Showing {products.length} of many products
                </p>
                <Select value={currentSort} onValueChange={handleSortChange}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                        {sortOptions.map(opt => (
                            <SelectItem key={opt.value} value={opt.value}>
                                {opt.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            
            {renderProductGrid()}

            {pagination.page < pagination.totalPages && !isLoading && (
              <div className="mt-12 text-center">
                <Button onClick={() => loadProducts(pagination.page + 1)} variant="outline" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Load More Products
                </Button>
              </div>
            )}
             {isLoading && products.length > 0 && ( 
                <div className="mt-12 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto" />
                </div>
            )}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}


function CardSkeleton() {
  return (
    <div className="flex flex-col space-y-3">
      <Skeleton className="h-[250px] w-full rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopPageLoadingSkeleton />}>
      <ShopPageContent />
    </Suspense>
  );
}

function ShopPageLoadingSkeleton() { // This is the main skeleton for the whole page before Suspense resolves
  return (
     <PageWrapper>
      <div className="container py-4 md:py-8">
        <header className="mb-6 md:mb-8 text-center">
          <Skeleton className="h-10 w-1/2 mx-auto mb-2" />
          <Skeleton className="h-6 w-3/4 mx-auto" />
        </header>
        <div className="flex flex-col md:flex-row gap-8">
          <div className="w-full md:w-72 lg:w-80 space-y-6 p-4"> {/* Sidebar Skeleton */}
            <Skeleton className="h-8 w-3/4 mb-4" />
            {[...Array(5)].map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-6 w-1/2 mb-2" />
                <Skeleton className="h-5 w-full" />
                <Skeleton className="h-5 w-full" />
              </div>
            ))}
          </div>
          <div className="flex-1"> {/* Product Grid Skeleton */}
            <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
              {[...Array(8)].map((_, i) => <CardSkeleton key={i} />)}
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  )
}

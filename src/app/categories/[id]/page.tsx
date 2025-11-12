
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { PageWrapper } from "@/components/layout/PageWrapper";
import { ProductCard } from "@/components/shared/ProductCard";
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Category, Product } from '@/types';
import { getCategoryById } from '@/services/categoryService';
import { getProducts } from '@/services/productService';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function CategoryPage() {
  const params = useParams();
  const id = params.id as string;
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      const fetchData = async () => {
        setLoading(true);
        try {
          const fetchedCategory = await getCategoryById(id);
          setCategory(fetchedCategory);
          if (fetchedCategory) {
            const { products: fetchedProducts } = await getProducts(1, 20, { categoryIds: [id] }, true);
            setProducts(fetchedProducts);
          }
        } catch (error) {
          console.error("Error fetching category page data:", error);
          setCategory(null);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [id]);

  if (loading) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12">
          <Skeleton className="h-12 w-1/3 mb-4" />
          <Skeleton className="h-[300px] w-full mb-8" />
          <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
            {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-72 w-full" />)}
          </div>
        </div>
      </PageWrapper>
    );
  }

  if (!category) {
    return (
      <PageWrapper>
        <div className="container py-6 md:py-12 text-center">
          <h1 className="text-2xl font-bold text-destructive mb-4">Category Not Found</h1>
          <p className="text-muted-foreground mb-6">The category you are looking for does not exist or could not be loaded.</p>
          <Button asChild>
            <Link href="/shop"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Shop</Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <section className="relative h-[40vh] min-h-[250px] flex items-center justify-center text-center text-white bg-black">
        {category.heroImage && (
          <Image
            src={category.heroImage}
            alt={category.name}
            layout="fill"
            objectFit="cover"
            className="opacity-40"
            priority
          />
        )}
        <div className="relative z-10 container p-4 md:p-8">
          <h1 className="font-headline text-4xl md:text-6xl font-bold mb-3">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-lg text-white/80 max-w-3xl mx-auto">
              {category.description}
            </p>
          )}
        </div>
      </section>

      <section className="py-6 md:py-12">
        <div className="container">
          {products.length > 0 ? (
            <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 lg:gap-6">
              {products.map(product => (
                <div key={product.id} className="w-full max-w-xs justify-self-center xl:justify-self-center">
                    <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-xl text-muted-foreground">No products found in this category yet.</p>
              <Button asChild className="mt-6">
                <Link href="/shop">Explore Other Products</Link>
              </Button>
            </div>
          )}
        </div>
      </section>
    </PageWrapper>
  );
}

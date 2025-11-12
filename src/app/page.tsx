
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { ProductCard } from '@/components/shared/ProductCard';
import { ArrowRight, Mail } from 'lucide-react';
import type { Product, Collection, Drop, Category, HomepageConfig, PageContent, SiteSettings } from '@/types';
import { getCollectionById } from '@/services/collectionService';
import { getDropById } from '@/services/dropService';
import { getProducts } from '@/services/productService';
import { getCategoryById } from '@/services/categoryService';
import { getHomepageConfig, getCacheSettings, getPageContent, getSiteSettings } from '@/services/homepageConfigService';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Card } from '@/components/ui/card';

const ProductGridSkeleton = () => (
     <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-6 xxs:gap-x-4 xxs:gap-y-8 sm:gap-x-6 sm:gap-y-10">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="w-full flex flex-col space-y-3">
          <Skeleton className="h-[250px] sm:h-[300px] w-full" />
          <div className="space-y-2 text-center">
            <Skeleton className="h-4 w-4/5 mx-auto" />
            <Skeleton className="h-4 w-2/5 mx-auto" />
          </div>
        </div>
      ))}
    </div>
);

const HeroSkeleton = () => (
    <div className="grid md:grid-cols-2 items-center gap-8 h-full">
        <div className="flex flex-col items-start p-2 md:p-4">
            <Skeleton className="h-20 md:h-28 w-4/5 mb-4" />
            <Skeleton className="h-6 md:h-7 w-3/5 mb-8" />
            <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="w-full h-[50vh] md:h-full" />
    </div>
);


export default function HomePage() {
  const { toast } = useToast();
  const [config, setConfig] = useState<HomepageConfig | null>(null);
  const [pageContent, setPageContent] = useState<PageContent | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  
  const [featuredCollection, setFeaturedCollection] = useState<Collection | null>(null);
  const [collectionProducts, setCollectionProducts] = useState<Product[]>([]);
  
  const [latestDrop, setLatestDrop] = useState<Drop | null>(null);
  const [dropProducts, setDropProducts] = useState<Product[]>([]);
  
  const [featuredCategories, setFeaturedCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState({
      config: true,
      drop: true,
      categories: true,
      content: true,
      settings: true,
      collection: true,
  });
  const [cacheBuster, setCacheBuster] = useState<string | undefined>(undefined);

  useEffect(() => {
    const fetchConfigAndContent = async () => {
      try {
        setLoading(prev => ({...prev, config: true, content: true, settings: true}));
        const { disableCache, cacheBuster: newCacheBuster } = await getCacheSettings();
        if (disableCache) setCacheBuster(newCacheBuster);

        const [homepageConfig, content, settings] = await Promise.all([
            getHomepageConfig(),
            getPageContent(),
            getSiteSettings(),
        ]);
        setConfig(homepageConfig);
        setPageContent(content);
        setSiteSettings(settings);
      } catch (e) {
        console.error("Error fetching homepage config or content:", e);
        toast({ title: "Error", description: "Could not load homepage configuration.", variant: "destructive" });
      } finally {
        setLoading(prev => ({...prev, config: false, content: false, settings: false}));
      }
    };
    fetchConfigAndContent();
  }, [toast]);
  
  useEffect(() => {
    if (config?.showFeaturedCollection && config.featuredCollectionId) {
      const fetchCollectionData = async () => {
        try {
          setLoading(prev => ({...prev, collection: true}));
          const collection = await getCollectionById(config.featuredCollectionId!);
          setFeaturedCollection(collection);
          if (collection) {
            const { products } = await getProducts(1, 4, { collectionIds: [collection.id] }, true);
            setCollectionProducts(products);
          }
        } catch (e) {
          console.error("Error fetching featured collection:", e);
        } finally {
          setLoading(prev => ({...prev, collection: false}));
        }
      };
      fetchCollectionData();
    } else {
        setLoading(prev => ({...prev, collection: false}));
    }

    if (config?.showFeaturedDrop && config.featuredDropId) {
       const fetchDropData = async () => {
        try {
          setLoading(prev => ({...prev, drop: true}));
          const drop = await getDropById(config.featuredDropId!);
          setLatestDrop(drop);
          if (drop) {
            const { products } = await getProducts(1, 4, { dropIds: [drop.id] }, true);
            setDropProducts(products);
          }
        } catch (e) {
          console.error("Error fetching featured drop:", e);
        } finally {
          setLoading(prev => ({...prev, drop: false}));
        }
      };
      fetchDropData();
    } else {
        setLoading(prev => ({...prev, drop: false}));
    }

    if (config?.showFeaturedCategories && config.featuredCategoryIds && config.featuredCategoryIds.length > 0) {
        const fetchCategoriesData = async () => {
            try {
                setLoading(prev => ({...prev, categories: true}));
                const categoryPromises = config.featuredCategoryIds!.map(id => getCategoryById(id));
                const categories = await Promise.all(categoryPromises);
                setFeaturedCategories(categories.filter(Boolean) as Category[]);
            } catch (e) {
                console.error("Error fetching featured categories:", e);
            } finally {
                setLoading(prev => ({...prev, categories: false}));
            }
        };
        fetchCategoriesData();
    } else {
        setLoading(prev => ({...prev, categories: false}));
    }
  }, [config]);

  const getImageUrl = (baseUrl?: string | null) => {
    if (!baseUrl) return "https://placehold.co/800x1000.png?text=BJ+CLOTHING";
    if (cacheBuster) {
      return `${baseUrl}?t=${cacheBuster}`;
    }
    return baseUrl;
  };
  
  const isTitanTheme = siteSettings?.activeTheme === 'titan';
  
  const allContentLoading = loading.config || loading.content || loading.settings;

  return (
    <PageWrapper>
      <section className="w-full bg-background text-foreground">
        <div className={cn(!isTitanTheme && "container h-full")}>
            {allContentLoading ? <HeroSkeleton /> : (
                isTitanTheme ? (
                    <div className="grid min-h-[60vh] md:min-h-[80vh] md:grid-cols-2">
                        {/* Text content container */}
                        <div className="container row-start-1 col-start-1 flex flex-col items-center justify-center text-center p-2 md:p-6 md:items-start md:text-left z-10">
                            <div className="md:max-w-md space-y-6">
                                <h1 className="font-headline text-5xl md:text-6xl lg:text-7xl font-bold !leading-tight tracking-tighter text-white md:text-foreground">
                                    {pageContent?.home_hero_title || "Modern Essentials."}
                                </h1>
                                <p className="text-base text-white/80 md:text-muted-foreground max-w-md mx-auto md:mx-0">
                                    {pageContent?.home_hero_subtitle || "A curated selection of clothing, defined by contemporary style and superior quality. For the modern fashion enthusiast."}
                                </p>
                                {pageContent?.home_hero_button_enabled && (
                                    <Button asChild size="lg" variant="secondary" className="mt-2">
                                        <Link href={pageContent.home_hero_button_url || '/shop'}>{pageContent.home_hero_button_text || 'Explore The Collection'}</Link>
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Image container for all sizes */}
                        <div className="row-start-1 col-start-1 md:col-start-2 h-full w-full">
                            <div className="relative w-full h-full min-h-[60vh] md:min-h-[80vh] gem-shimmer overflow-hidden">
                                <Image
                                    src={getImageUrl(config?.heroImageURL)}
                                    alt="Fashion clothing display"
                                    layout="fill"
                                    objectFit="cover"
                                    quality={90}
                                    className="bg-muted transition-all duration-700 ease-out"
                                    data-ai-hint="fashion model"
                                    priority
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent md:hidden" aria-hidden="true" />
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="container h-full grid md:grid-cols-2 items-center gap-16 md:gap-20 lg:gap-28 py-32 md:py-48 lg:py-64 min-h-[calc(100vh-8rem)]">
                        <div className="flex flex-col items-start text-left animate-in fade-in slide-in-from-bottom-12 duration-1000 ease-out gallery-text-block space-y-20 md:space-y-24">
                            <h1 className="text-gallery-heading text-4xl md:text-5xl lg:text-6xl font-light !leading-relaxed tracking-wide max-w-lg">
                                {pageContent?.home_hero_title || "An Investment in Timeless Style."}
                            </h1>
                            <p className="text-gallery-body text-base md:text-lg text-muted-foreground max-w-md leading-relaxed font-light">
                                {pageContent?.home_hero_subtitle || "Discover stylish clothing and premium fashion. Each piece tells a story of contemporary design and unparalleled quality."}
                            </p>
                            {pageContent?.home_hero_button_enabled && (
                                <Button variant="link" asChild className="mt-8 p-0 text-base font-light opacity-70 hover:opacity-100 transition-opacity">
                                    <a href={pageContent.home_hero_button_url || '/shop'}>{pageContent.home_hero_button_text || 'Explore The Collection'} <ArrowRight className="ml-2 h-4 w-4" /></a>
                                </Button>
                            )}
                        </div>
                         <div className="relative w-full h-[60vh] md:h-[75vh] animate-in fade-in duration-1000 ease-out overflow-hidden natural-context">
                            <Image 
                                src={getImageUrl(config?.heroImageURL)}
                                alt="Fashion clothing display" 
                                layout="fill" 
                                objectFit="cover" 
                                quality={90}
                                className="bg-muted transition-opacity duration-700 ease-out"
                                data-ai-hint="fashion model"
                                priority 
                            />
                        </div>
                    </div>
                )
            )}
        </div>
      </section>
      
      {/* Featured Collection Section */}
      {config?.showFeaturedCollection && (
        <section className="py-16 md:py-24 lg:py-32 bg-background">
          <div className="container">
            {loading.collection ? (
                <>
                    <div className="text-center mb-16">
                        <Skeleton className="h-10 w-1/3 mx-auto mb-4" />
                        <Skeleton className="h-5 w-1/2 mx-auto" />
                    </div>
                    <ProductGridSkeleton />
                </>
            ) : featuredCollection && (
                <>
                 <div className="text-center mb-24 md:mb-32 gallery-text-block space-y-10 md:space-y-12">
                    <h2 className="text-gallery-heading text-3xl md:text-4xl font-light text-foreground tracking-wide">{featuredCollection.name}</h2>
                    {featuredCollection.description && <p className="text-gallery-body text-base md:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed font-light px-4">{featuredCollection.description}</p>}
                    </div>

                    {collectionProducts.length > 0 ? (
                        <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-16 xxs:gap-x-6 xxs:gap-y-16 sm:gap-x-8 sm:gap-y-20 lg:gap-x-10 lg:gap-y-24">
                            {collectionProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                    <p className="text-center text-muted-foreground py-20 font-light text-gallery-body gallery-text-block-sm">No products currently featured in this collection.</p>
                    )}
                </>
            )}
          </div>
        </section>
      )}

      {/* Craftsmanship Section */}
      {pageContent?.home_craftsmanship_title && (
        <section className={cn("py-8 md:py-16 lg:py-24 bg-background")}>
            {isTitanTheme ? (
                 <div className="container grid md:grid-cols-2 gap-12">
                    <div className="relative w-full h-full min-h-[400px] md:order-first">
                         <div className="md:hidden">
                            <h3 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground">
                                {pageContent.home_craftsmanship_subtitle || 'Our Philosophy'}
                            </h3>
                            <h2 className="font-headline text-3xl font-bold mt-4">
                                {pageContent.home_craftsmanship_title}
                            </h2>
                        </div>
                        <Image 
                            src={getImageUrl(pageContent.home_craftsmanship_image_url)}
                            alt="Craftsmanship"
                            fill
                            objectFit="cover"
                            className="mt-4 md:mt-0"
                            data-ai-hint="jewelry workshop"
                        />
                    </div>
                    <div className="relative z-10 p-6 md:p-0 rounded-lg max-w-md text-left md:text-inherit bg-none flex flex-col justify-center">
                        <div className="hidden md:block">
                            <h3 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground">
                                {pageContent.home_craftsmanship_subtitle || 'Our Philosophy'}
                            </h3>
                            <h2 className="font-headline text-3xl md:text-4xl font-bold mt-4">
                                {pageContent.home_craftsmanship_title}
                            </h2>
                        </div>
                        <p className="mt-4 text-muted-foreground leading-relaxed">
                            {pageContent.home_craftsmanship_body}
                        </p>
                        {pageContent?.home_craftsmanship_button_enabled && (
                            <Button asChild variant="secondary" className="mt-6 md:variant-link md:px-0">
                                <Link href={pageContent.home_craftsmanship_button_url || '/about'}>
                                    {pageContent.home_craftsmanship_button_text || 'Learn More'} <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            ) : (
                <div className="container">
                    <div className="max-w-3xl mx-auto text-center">
                        <h3 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground">
                            {pageContent.home_craftsmanship_subtitle || 'Our Promise'}
                        </h3>
                        <h2 className="font-headline text-3xl md:text-4xl font-bold mt-4">
                            {pageContent.home_craftsmanship_title}
                        </h2>
                        <p className="mt-4 text-muted-foreground leading-relaxed">
                            {pageContent.home_craftsmanship_body}
                        </p>
                        {pageContent.home_craftsmanship_button_enabled && (
                            <Button asChild variant="link" className="mt-6">
                                <Link href={pageContent.home_craftsmanship_button_url || '/about'}>
                                    {pageContent.home_craftsmanship_button_text || 'Learn More'} <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </section>
      )}
      
       {/* Featured Drop Section */}
      {config?.showFeaturedDrop && (
        <section className="py-16 md:py-24 lg:py-32 bg-background">
          <div className="container">
            {loading.drop ? (
                <>
                    <div className="text-center mb-16">
                        <Skeleton className="h-10 w-1/3 mx-auto mb-4" />
                        <Skeleton className="h-5 w-1/2 mx-auto" />
                    </div>
                    <ProductGridSkeleton />
                </>
            ) : latestDrop && (
                <>
                 <div className="text-center mb-24 md:mb-32 gallery-text-block space-y-10 md:space-y-12">
                    <h2 className="text-gallery-heading text-3xl md:text-4xl font-light text-foreground tracking-wide">{latestDrop.name}</h2>
                    {latestDrop.description && <p className="text-gallery-body text-base md:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed font-light px-4">{latestDrop.description}</p>}
                    </div>

                    {dropProducts.length > 0 ? (
                        <div className="grid grid-cols-1 xxs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-16 xxs:gap-x-6 xxs:gap-y-16 sm:gap-x-8 sm:gap-y-20 lg:gap-x-10 lg:gap-y-24">
                            {dropProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                    <p className="text-center text-muted-foreground py-20 font-light text-gallery-body gallery-text-block-sm">No products currently featured in this drop.</p>
                    )}
                </>
            )}
          </div>
        </section>
      )}

      {/* Featured Categories Section */}
      {config?.showFeaturedCategories && (
          <section className="py-8 md:py-16 lg:py-24 bg-background">
              <div className="container">
                  {loading.categories ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
                      </div>
                  ) : featuredCategories.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                          {featuredCategories.map(category => (
                              <Link href={`/categories/${category.id}`} key={category.id} className="group relative block overflow-hidden">
                                  <Card className="h-64">
                                      {category.heroImage && (
                                          <Image
                                              src={category.heroImage}
                                              alt={category.name}
                                              fill
                                              sizes="(max-width: 768px) 100vw, 33vw"
                                              className="object-cover transition-transform duration-500 ease-in-out group-hover:scale-110"
                                          />
                                      )}
                                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                          <h3 className="font-headline text-2xl text-white font-bold">{category.name}</h3>
                                      </div>
                                  </Card>
                              </Link>
                          ))}
                      </div>
                  )}
              </div>
          </section>
      )}
      
       {/* Featured Grid Section (Titan Theme) */}
       {isTitanTheme && pageContent?.home_featured_grid_title && (
         <section className="py-8 md:py-16 lg:py-24 bg-card">
           <div className="container">
             <div className="text-center mb-6 md:mb-12 max-w-xl mx-auto">
               <h3 className="text-sm font-semibold tracking-wider uppercase text-muted-foreground">{pageContent.home_featured_grid_subtitle}</h3>
               <h2 className="font-headline text-3xl md:text-4xl font-bold mt-4">{pageContent.home_featured_grid_title}</h2>
             </div>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-6">
                {[
                    pageContent.home_featured_grid_image_1_url,
                    pageContent.home_featured_grid_image_2_url,
                    pageContent.home_featured_grid_image_3_url,
                    pageContent.home_featured_grid_image_4_url
                ].map((url, index) => (
                    url ? (
                        <div key={index} className="relative aspect-[4/5] w-full overflow-hidden bg-muted group">
                            <Image
                                src={getImageUrl(url)}
                                alt={`Featured grid image ${index + 1}`}
                                fill
                                sizes="(max-width: 768px) 50vw, 25vw"
                                className="object-cover w-full h-full transition-transform duration-500 ease-in-out group-hover:scale-105"
                                data-ai-hint="lifestyle fashion"
                            />
                        </div>
                    ) : null
                ))}
             </div>
           </div>
         </section>
       )}

       {/* Closing Statement Section (Titan Theme) */}
       {isTitanTheme && pageContent?.home_closing_statement_title && (
          <section className="py-8 md:py-16 lg:py-24 bg-background">
            <div className="container grid md:grid-cols-2 gap-12">
                <div className="relative aspect-[4/5] w-full h-[50vh] md:h-auto md:aspect-auto md:min-h-[400px] bg-muted md:order-first">
                    <Image
                        src={getImageUrl(pageContent.home_closing_statement_image_url)}
                        alt="Closing statement visual"
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                        data-ai-hint="abstract texture"
                    />
                </div>
                <div className="max-w-md text-left flex flex-col justify-center">
                     <h2 className="font-headline text-3xl md:text-4xl font-bold">{pageContent.home_closing_statement_title}</h2>
                     <p className="mt-4 text-muted-foreground leading-relaxed">{pageContent.home_closing_statement_body}</p>
                </div>
            </div>
          </section>
       )}
    </PageWrapper>
  );
}
